import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Highlight, themes } from "prism-react-renderer";
import { errorText, http } from "./api";
import Chat from "./Chat";

export interface SourceFile { path: string; language: string; lines: number; imports: string[]; symbols: { name: string; kind: string; line: number }[] }

export default function SourceViewer({ repoId, files, target, onCite }: { repoId: string; files: SourceFile[]; target?: { path: string; line: number }; onCite: (path: string, line: number) => void }) {
  const [path, setPath] = useState("");
  const [search, setSearch] = useState("");
  const [line, setLine] = useState(0);
  const file = files.find((f) => f.path === path);
  const source = useQuery({
    queryKey: ["repo", repoId, "source", path], enabled: !!path, retry: false,
    queryFn: async () => (await http.get(`/repositories/${repoId}/source`, { params: { path } })).data.data.content as string,
  });
  useEffect(() => { if (target) { setPath(target.path); setLine(target.line); } }, [target]);
  useEffect(() => { if (source.data !== undefined) document.getElementById(`L${line}`)?.scrollIntoView?.({ block: "center" }); }, [source.data, line, target]);
  const q = search.toLowerCase();
  function jump(n: number) {
    setLine(n);
    document.getElementById(`L${n}`)?.scrollIntoView({ block: "center" });
  }
  return (
    <div className="grid lg:h-[calc(100dvh-6.5rem)] lg:grid-cols-[15rem_minmax(0,1fr)_24rem]">
      <nav aria-label="Files" className="pane max-h-64 lg:max-h-none">
        <input aria-label="Find a file" placeholder="Find a file" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-2 w-full" />
        {files.filter((f) => f.path.toLowerCase().includes(q)).map((f) =>
          <button key={f.path} title={f.path} aria-current={f.path === path} onClick={() => { setPath(f.path); setLine(0); }} className="row font-mono">{f.path}</button>)}
      </nav>
      <main className="flex min-h-96 min-w-0 flex-col border-line lg:border-x">
        <div className="flex items-center gap-2 border-b border-line px-3 py-1">
          <span className="truncate font-mono">{path || "No file open"}</span>
          {file && !!file.symbols.length && <select aria-label="Jump to symbol" className="ml-auto max-w-48" value="" onChange={(e) => jump(Number(e.target.value))}>
            <option value="">Jump to symbol</option>
            {file.symbols.map((s, i) => <option key={i} value={s.line}>{s.kind} {s.name}</option>)}
          </select>}
          {source.data !== undefined && <button className="quiet" onClick={() => navigator.clipboard.writeText(source.data)}>Copy</button>}
        </div>
        {!file && <p className="p-4 text-muted">Select a file to read it and run actions on it.</p>}
        {source.isLoading && <p className="p-4 text-muted">Loading source…</p>}
        {source.error && <p role="alert" className="p-4 text-bad">{errorText(source.error)}</p>}
        {file && source.data !== undefined && <Highlight theme={themes.vsDark} code={source.data.replace(/\n$/, "")} language={file.language === "typescript" ? "tsx" : file.language === "javascript" ? "jsx" : file.language}>
          {({ tokens, getLineProps, getTokenProps }) =>
            <pre className="min-h-0 flex-1 overflow-auto py-2 font-mono text-[13px] leading-6">
              {tokens.map((row, i) => <div key={i} {...getLineProps({ line: row })} id={`L${i + 1}`} style={line === i + 1 ? { background: "#4a3f22" } : undefined}>
                <span className="mr-4 inline-block w-12 select-none text-right opacity-40">{i + 1}</span>
                {row.map((token, k) => <span key={k} {...getTokenProps({ token })} />)}
              </div>)}
            </pre>}
        </Highlight>}
      </main>
      <Chat repoId={repoId} path={path} onCite={onCite} />
    </div>
  );
}
