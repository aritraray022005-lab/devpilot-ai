export interface Llm {
  embed(texts: string[], task: "RETRIEVAL_DOCUMENT" | "CODE_RETRIEVAL_QUERY"): Promise<number[][]>;
  answer(system: string, turns: { role: "user" | "model"; text: string }[]): Promise<string>;
}
export const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

export function gemini(key: string | undefined, chatModel: string, embedModel: string, wait = 2000): Llm {
  async function call(model: string, method: string, body: object): Promise<any> {
    if (!key) throw fail(503, "AI chat is not configured. Set GEMINI_API_KEY in .env and restart.");
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:${method}`, {
        method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body), signal: AbortSignal.timeout(60_000),
      }).catch(() => null);
      if (res?.ok) return res.json();
      const retryable = !res || res.status === 429 || res.status >= 500;
      if (retryable && attempt < 3) { await new Promise((r) => setTimeout(r, wait * 2 ** attempt)); continue; }
      if (res?.status === 429) throw fail(429, "Gemini rate limit reached. Wait a minute and try again.");
      throw fail(502, `Gemini request failed (${res?.status ?? "no response"}). Check the API key and model names.`);
    }
  }
  return {
    async embed(texts, taskType) {
      const data = await call(embedModel, "batchEmbedContents", { requests: texts.map((text) => ({
        model: `models/${embedModel}`, content: { parts: [{ text }] }, taskType, outputDimensionality: 768 })) });
      return data.embeddings.map((e: any) => e.values);
    },
    async answer(system, turns) {
      const data = await call(chatModel, "generateContent", {
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
        generationConfig: { maxOutputTokens: 4096 },
      });
      const text = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("");
      if (!text) throw fail(502, "Gemini returned no answer. Try rephrasing the question.");
      return text;
    },
  };
}
