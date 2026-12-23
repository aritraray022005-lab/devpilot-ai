import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Highlight, themes } from "prism-react-renderer";
import { errorText, http } from "./api";

export default function Chat({ repoId, path, onCite }: { repoId: string; path: string; onCite: (path: string, line: number) => void }) {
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
  const assist = useMutation({ mutationFn: async (v: { path: string; task: string }) => (await http.post(`${base}/assist`, v, { timeout: 300_000 })).data.data.text as string });
  const error = assist.error || build.error || ask.error || remove.error || list.error || thread.error;
  function submit(e: FormEvent) { e.preventDefault(); ask.mutate(question); }
  const actions = {
    "Explain": "Explain what this file does and how its parts fit together.",
    "Find bugs": "Find real bugs and security problems, ordered by severity, each with a fix.",
    "Write tests": "Write unit tests for this file using the usual test framework for its language.",
    "Refactor": "Suggest refactors that improve readability without changing behaviour, with code.",
  };
  return (
    <aside className="pane flex flex-col gap-3">
      {path ? <div className="flex flex-wrap gap-2">
        {Object.entries(actions).map(([label, task]) => <button key={label} className="quiet" disabled={assist.isPending} onClick={() => assist.mutate({ path, task })}>{label}</button>)}
      </div> : <p className="text-muted">Open a file to explain it, find bugs, write tests or refactor.</p>}
      {assist.isPending && <p className="animate-pulse text-muted">Working on {assist.variables.path}…</p>}
      {assist.data && <article className="msg"><strong className="font-mono">{assist.variables.path}</strong><Answer text={assist.data} /></article>}
      <div className="flex gap-2 border-t border-line pt-3">
        <select aria-label="Conversation history" disabled={ask.isPending} value={id} onChange={(e) => setId(e.target.value)} className="min-w-0 flex-1">
          <option value="">New conversation</option>
          {list.data?.map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        {id && <button className="quiet" disabled={ask.isPending || remove.isPending} onClick={() => remove.mutate()}>Delete</button>}
      </div>
      {index.data && !index.data.ready && <div>
        <button onClick={() => build.mutate()} disabled={build.isPending}>{build.isPending ? "Indexing…" : "Index for chat"}</button>
        <p className="mt-1 text-muted">Needed once before asking about the whole repository.</p>
      </div>}
      {id && thread.data?.map((m: any, i: number) => <article key={i} className="msg">
        <strong>{m.role === "user" ? "You" : "DevPilot"}</strong>
        <Answer text={m.text} />
        {m.sources.map((s: any) => <button key={s.label} onClick={() => onCite(s.filePath, s.startLine)} className="row font-mono !text-signal">[{s.label}] {s.filePath}:{s.startLine}–{s.endLine}</button>)}
        {m.role === "model" && !m.sources.length && <p className="text-muted">No sources cited, so verify this answer.</p>}
      </article>)}
      {ask.isPending && <p className="animate-pulse text-muted">Searching the code for “{ask.variables}”…</p>}
      {error && <p role="alert" className="text-bad">{errorText(error)}</p>}
      <form onSubmit={submit} className="mt-auto space-y-2">
        <textarea aria-label="Question" placeholder="Ask about the repository (Ctrl+Enter to send)" rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit(); }} maxLength={2000} required className="w-full" />
        <button disabled={ask.isPending || !index.data?.ready}>Send</button>
        <p className="text-muted">Code you index or run actions on is sent to Google Gemini.</p>
      </form>
    </aside>
  );
}

// Markdown without raw HTML, so model output can't inject markup.
function Answer({ text }: { text: string }) {
  return <div className="prose-chat"><Markdown remarkPlugins={[remarkGfm]} components={{
    pre: ({ children }) => <>{children}</>,
    img: () => null,
    a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
    code: ({ className, children }) => {
      const code = String(children).replace(/\n$/, "");
      const language = /language-(\w+)/.exec(className ?? "")?.[1];
      if (!language && !code.includes("\n")) return <code>{children}</code>;
      return <div className="overflow-hidden rounded-lg bg-[#1e1e1e] text-white">
        <button className="m-1 !bg-white/10 !text-white text-xs" onClick={() => navigator.clipboard.writeText(code)}>Copy code</button>
        <Highlight theme={themes.vsDark} code={code} language={language ?? "text"}>
          {({ tokens, getLineProps, getTokenProps }) => <pre className="overflow-auto p-3 font-mono text-xs">
            {tokens.map((line, i) => <div key={i} {...getLineProps({ line })}>{line.map((token, k) => <span key={k} {...getTokenProps({ token })} />)}</div>)}
          </pre>}
        </Highlight>
      </div>;
    },
  }}>{text}</Markdown></div>;
}
