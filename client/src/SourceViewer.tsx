import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Highlight, themes } from "prism-react-renderer";
import { errorText, http } from "./api";

export interface SourceFile { path: string; language: string; lines: number; imports: string[]; symbols: { name: string; kind: string; line: number }[] }

export default function SourceViewer({ repoId, files, target }: { repoId: string; files: SourceFile[]; target?: { path: string; line: number } }) {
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
    <div className="mt-3 grid gap-3 md:grid-cols-[15rem_minmax(0,1fr)_14rem]">
      <nav aria-label="Files" className="max-h-[70vh] overflow-auto">
        <label>Find a file<input value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        {files.filter((f) => f.path.toLowerCase().includes(q)).map((f) =>
          <button key={f.path} aria-current={f.path === path} onClick={() => { setPath(f.path); setLine(0); }}
            className={`mt-1 block w-full break-all text-left !font-normal ${f.path === path ? "" : "!bg-transparent !text-text"}`}>{f.path}</button>)}
      </nav>
      <div className="min-w-0">
        {!file && <p className="text-muted">Select a file to read its source.</p>}
        {source.isLoading && <p className="text-muted">Loading source…</p>}
        {source.error && <p role="alert">{errorText(source.error)}</p>}
        {file && source.data !== undefined && <Highlight theme={themes.vsDark} code={source.data.replace(/\n$/, "")} language={file.language === "typescript" ? "tsx" : file.language === "javascript" ? "jsx" : file.language}>
          {({ tokens, getLineProps, getTokenProps, style }) =>
            <pre style={style} className="max-h-[70vh] overflow-auto rounded p-3 text-sm">
              {tokens.map((row, i) => <div key={i} {...getLineProps({ line: row })} id={`L${i + 1}`} style={line === i + 1 ? { background: "#3a4a63" } : undefined}>
                <span className="mr-4 inline-block w-10 select-none text-right opacity-50">{i + 1}</span>
                {row.map((token, k) => <span key={k} {...getTokenProps({ token })} />)}
              </div>)}
            </pre>}
        </Highlight>}
      </div>
      {file && <aside className="max-h-[70vh] overflow-auto break-words">
        <h3 className="font-semibold">Symbols</h3>
        {!file.symbols.length && <p className="text-muted">None found</p>}
        {file.symbols.map((s, i) => <button key={i} onClick={() => jump(s.line)} className="block !bg-transparent !px-0 !py-1 text-left !font-normal !text-signal">{s.kind} {s.name}, line {s.line}</button>)}
        <h3 className="mt-3 font-semibold">Imports</h3>
        {!file.imports.length && <p className="text-muted">None found</p>}
        {file.imports.map((m, i) => <p key={i} className="text-sm text-muted">{m}</p>)}
      </aside>}
    </div>
  );
}
