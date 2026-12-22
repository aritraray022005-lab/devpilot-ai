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
    <div className="flex-1">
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
      {!selected && <div className="mx-auto max-w-md px-4 py-24">
        <h1 className="text-xl font-semibold">Welcome, {name}</h1>
        <p className="mt-2 text-muted">Import a public JavaScript, TypeScript or Python repository to read its code, ask questions, find bugs and draft tests. Up to 80 files are imported.</p>
      </div>}
      {repo.isLoading && <p className="p-4 text-muted">Loading repository…</p>}
      {repo.data && <SourceViewer key={selected} repoId={selected} files={repo.data.files} target={target} onCite={(path, line) => setTarget({ path, line })} />}
    </div>
  );
}
