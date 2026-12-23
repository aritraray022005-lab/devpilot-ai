import { createHash } from "node:crypto";

const secret = /AIza[\w-]{35}|gh[pousr]_\w{36}|sk-[\w-]{32,}|AKIA[A-Z0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|mongodb(\+srv)?:\/\/[^\s"']+:[^\s"'@]+@/;

export function chunk(path: string, content: string, symbolLines: number[], size = 60, overlap = 8) {
  const lines = content.replace(/\n$/, "").split("\n");
  const out: { filePath: string; startLine: number; endLine: number; content: string; hash: string }[] = [];
  for (let start = 0; start < lines.length; ) {
    let end = Math.min(start + size, lines.length);
    let next = end;
    if (end < lines.length) {
      // Prefer to break just before a function or class; otherwise overlap the cut.
      const boundary = symbolLines.map((l) => l - 1).filter((l) => l > start + size / 3 && l <= end);
      if (boundary.length) end = next = Math.max(...boundary);
      else next = end - overlap;
    }
    const text = lines.slice(start, end).join("\n").slice(0, 6000);
    if (text.trim() && !secret.test(text)) out.push({ filePath: path, startLine: start + 1, endLine: end, content: text,
      hash: createHash("sha256").update(`${path}:${start}:${text}`).digest("hex") });
    start = next;
  }
  return out;
}
