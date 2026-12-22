import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorText, http } from "./api";

export default function Chat({ repoId, onCite }: { repoId: string; onCite: (path: string, line: number) => void }) {
  const cache = useQueryClient();
  const base = `/chat/repositories/${repoId}`;
  const [id, setId] = useState("");
  const [question, setQuestion] = useState("");
  const get = async (url: string) => (await http.get(base + url)).data.data;
  const index = useQuery({ queryKey: ["chat", repoId, "index"], queryFn: () => get("/index") });
  const list = useQuery({ queryKey: ["chat", repoId, "list"], queryFn: () => get("/conversations") });
  const thread = useQuery({ queryKey: ["chat", repoId, id], enabled: !!id, queryFn: () => get(`/conversations/${id}`) });
  const refresh = () => cache.invalidateQueries({ queryKey: ["chat", repoId] });
  const build = useMutation({ mutationFn: () => http.post(`${base}/index`, {}, { timeout: 300_000 }), onSettled: refresh });
  const ask = useMutation({
    mutationFn: async (text: string) => {
      const chatId = id || (await http.post(`${base}/conversations`)).data.data.id;
      setId(chatId);
      await http.post(`${base}/conversations/${chatId}/messages`, { question: text }, { timeout: 300_000 });
    },
    onSuccess: () => setQuestion(""), onSettled: refresh,
  });
  const remove = useMutation({ mutationFn: () => http.delete(`${base}/conversations/${id}`), onSuccess: () => { setId(""); refresh(); } });
  const error = build.error || ask.error || remove.error || list.error || thread.error;
  function submit(e: FormEvent) { e.preventDefault(); ask.mutate(question); }
  return (
    <section className="mt-6 border-t border-line pt-4">
      <h2 className="font-semibold">Ask about this repository</h2>
      {index.data && !index.data.ready && <p className="mt-2">
        <button onClick={() => build.mutate()} disabled={build.isPending}>{build.isPending ? "Indexing…" : "Index for chat"}</button>
        <span className="ml-2 text-muted">Sends source code to Google Gemini.</span>
      </p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button disabled={ask.isPending} onClick={() => setId("")}>New conversation</button>
        {id && <button disabled={ask.isPending || remove.isPending} onClick={() => remove.mutate()}>Delete conversation</button>}
        <select aria-label="Conversation history" disabled={ask.isPending} value={id} onChange={(e) => setId(e.target.value)} className="min-w-0 rounded border border-line bg-ink px-2">
          <option value="">New conversation</option>
          {list.data?.map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </div>
      {id && thread.data?.map((m: any, i: number) => <article key={i} className="mt-3 rounded border border-line p-3">
        <strong>{m.role === "user" ? "You" : "DevPilot"}</strong>
        <p className="whitespace-pre-wrap break-words">{m.text}</p>
        {m.sources.map((s: any) => <button key={s.label} onClick={() => onCite(s.filePath, s.startLine)} className="mr-3 !bg-transparent !px-0 !py-1 !font-normal !text-signal underline">[{s.label}] {s.filePath}:{s.startLine}–{s.endLine}</button>)}
        {m.role === "model" && !m.sources.length && <p className="text-muted">No sources cited, so verify this answer.</p>}
      </article>)}
      {ask.isPending && <p className="mt-2 text-muted">Reading the code…</p>}
      {error && <p role="alert" className="mt-2 text-red-300">{errorText(error)}</p>}
      <form onSubmit={submit} className="mt-3 space-y-2">
        <label className="block">Question<input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={2000} required /></label>
        <button disabled={ask.isPending || !index.data?.ready}>Send</button>
      </form>
    </section>
  );
}
