import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorText, http } from "./api";
import Chat from "./Chat";
import SourceViewer from "./SourceViewer";

export default function Repositories() {
  const cache = useQueryClient();
  const [selected, setSelected] = useState("");
  const [target, setTarget] = useState<{ path: string; line: number }>();
  const list = useQuery({ queryKey: ["repos"], queryFn: async () => (await http.get("/repositories")).data.data });
  const repo = useQuery({ queryKey: ["repo", selected], enabled: !!selected, queryFn: async () => (await http.get(`/repositories/${selected}`)).data.data });
  const add = useMutation({
    mutationFn: async (repository: string) => (await http.post("/repositories", { repository }, { timeout: 120_000 })).data.data.id as string,
    onSuccess: (id) => { setSelected(id); cache.invalidateQueries({ queryKey: ["repos"] }); cache.invalidateQueries({ queryKey: ["repo", id] }); },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    add.mutate(String(new FormData(e.currentTarget).get("repository")));
  }
  return (
    <section className="mt-6 rounded border border-line bg-panel p-5">
      <h2 className="font-semibold">Repositories</h2>
      <form onSubmit={submit} className="mt-3 space-y-2">
        <label className="block">Public GitHub repository<input name="repository" required placeholder="owner/name" /></label>
        <button disabled={add.isPending}>{add.isPending ? "Importing…" : "Import repository"}</button>
      </form>
      {(add.error || list.error || repo.error) && <p role="alert" className="mt-2 text-red-300">{errorText(add.error || list.error || repo.error)}</p>}
      {list.data?.length === 0 && <p className="mt-3 text-muted">No repositories yet. Import one to see its files and functions.</p>}
      <ul className="mt-3 flex flex-wrap gap-2">
        {list.data?.map((r: any) => <li key={r.id}><button onClick={() => { setSelected(r.id); setTarget(undefined); }}>{r.fullName}</button></li>)}
      </ul>
      {repo.isFetching && <p className="mt-3 text-muted">Loading analysis…</p>}
      {repo.data && <div className="mt-4">
        <p>{repo.data.fullName}: {repo.data.files.length} files analyzed, {repo.data.skipped} skipped (limit 80).</p>
        <SourceViewer key={selected} repoId={selected} files={repo.data.files} target={target} />
        <Chat key={`chat-${selected}`} repoId={selected} onCite={(path, line) => setTarget({ path, line })} />
      </div>}
    </section>
  );
}
