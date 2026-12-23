import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorText, http } from "./api";
import SourceViewer from "./SourceViewer";

export default function Repositories({ name }: { name: string }) {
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
  const error = add.error || list.error || repo.error;
  return (
    <div className="flex flex-1">
      <nav aria-label="Workspace" className="hidden w-52 shrink-0 border-r border-line bg-panel p-3 xl:block">
        <button className="row !text-sm" aria-current={!selected} onClick={() => { setSelected(""); setTarget(undefined); }}>Overview</button>
        <p className="mt-4 px-2 text-xs text-muted">Repositories</p>
        {list.data?.map((r: any) => <button key={r.id} className="row" title={r.fullName} aria-current={r.id === selected} onClick={() => { setSelected(r.id); setTarget(undefined); }}>{r.fullName}</button>)}
      </nav>
      <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2">
        <form onSubmit={submit} className="flex gap-2">
          <input name="repository" aria-label="Public GitHub repository" required placeholder="owner/name or GitHub URL" className="w-64" />
          <button disabled={add.isPending}>{add.isPending ? "Importing…" : "Import"}</button>
        </form>
        <select aria-label="Repository" value={selected} onChange={(e) => { setSelected(e.target.value); setTarget(undefined); }}>
          <option value="">Open a repository</option>
          {list.data?.map((r: any) => <option key={r.id} value={r.id}>{r.fullName}</option>)}
        </select>
        {repo.data && <span className="text-muted">{repo.data.files.length} files, {repo.data.skipped} skipped</span>}
      </div>
      {error && <p role="alert" className="px-4 py-2 text-bad">{errorText(error)}</p>}
      {!selected && <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-semibold">Welcome, {name}</h1>
        <p className="mt-2 max-w-xl text-muted">Import a public JavaScript, TypeScript or Python repository to read its code, ask questions, find bugs and draft tests. Up to 80 files are imported.</p>
        {list.isPending && <p className="mt-8 animate-pulse text-muted">Loading repositories…</p>}
        {list.data?.length === 0 && <div className="card mt-8 border-dashed">No repositories yet. Paste a GitHub URL above and select Import.</div>}
        {!!list.data?.length && <>
          <h2 className="mt-8 font-semibold">Recently imported ({list.data.length})</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {list.data.map((r: any) => <button key={r.id} className="card !bg-panel text-left !text-text hover:border-signal" onClick={() => setSelected(r.id)}>
              <span className="block truncate font-mono">{r.fullName}</span><span className="mt-2 block text-xs text-muted">Open workspace</span>
            </button>)}
          </div>
        </>}
      </div>}
      {repo.isLoading && <p className="p-4 text-muted">Loading repository…</p>}
      {repo.data && <SourceViewer key={selected} repoId={selected} files={repo.data.files} target={target} onCite={(path, line) => setTarget({ path, line })} />}
      </div>
    </div>
  );
}
