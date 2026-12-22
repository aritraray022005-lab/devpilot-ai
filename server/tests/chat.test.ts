import { it, expect, vi } from "vitest";
import { chunk } from "../src/chunk.js";
import { gemini } from "../src/llm.js";

it("keeps original line numbers and skips secrets", () => {
  const lines = Array.from({ length: 150 }, (_, i) => `line ${i + 1}`);
  const chunks = chunk("a.js", lines.join("\n") + "\n", [50]);
  for (const c of chunks) expect(c.content).toBe(lines.slice(c.startLine - 1, c.endLine).join("\n"));
  expect(chunks[1].startLine).toBe(50);
  expect(chunks.at(-1)!.endLine).toBe(150);
  expect(chunk("a.js", "", [])).toEqual([]);
  expect(chunk("a.js", `const k = "AIza${"x".repeat(35)}"`, [])).toEqual([]);
});

it("retries rate limits, parses embeddings and requires a key", async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(new Response("", { status: 429 }))
    .mockResolvedValueOnce(Response.json({ embeddings: [{ values: [1, 2] }] }))
    .mockResolvedValue(new Response("", { status: 429 }));
  vi.stubGlobal("fetch", fetchMock);
  const llm = gemini("k", "c", "e", 1);
  expect(await llm.embed(["x"], "RETRIEVAL_DOCUMENT")).toEqual([[1, 2]]);
  await expect(llm.answer("s", [])).rejects.toMatchObject({ status: 429 });
  await expect(gemini(undefined, "c", "e").answer("s", [])).rejects.toMatchObject({ status: 503 });
  vi.unstubAllGlobals();
});
