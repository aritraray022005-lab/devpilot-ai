import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { analyze, languageOf } from "./analyze.js";

type File = Awaited<ReturnType<typeof analyze>>;
export interface Repo { fullName: string; branch: string; commit: string; skipped: number; files: (File & { content?: string })[] }
export interface RepoStore {
  source(userId: string, id: string, path: string): Promise<string | null>;
  save(userId: string, repo: Repo): Promise<string>;
  list(userId: string): Promise<{ id: string; fullName: string }[]>;
  get(userId: string, id: string): Promise<(Repo & { id: string }) | null>;
}

const schema = new mongoose.Schema({
  userId: { type: String, required: true }, fullName: { type: String, required: true },
  branch: String, commit: String, skipped: Number, files: [mongoose.Schema.Types.Mixed],
}, { timestamps: true });
schema.index({ userId: 1, fullName: 1 }, { unique: true });
const Model = mongoose.model("Repository", schema);

const Source = mongoose.model("SourceFile", new mongoose.Schema({
  userId: String, repoId: String, path: String, content: String,
}).index({ repoId: 1, path: 1 }, { unique: true }));

export const mongoRepos: RepoStore = {
  async save(userId, repo) {
    const doc = await Model.findOneAndUpdate({ userId, fullName: repo.fullName },
      { ...repo, files: repo.files.map(({ content, ...meta }) => meta) }, { upsert: true, returnDocument: "after" });
    const repoId = String(doc!._id);
    if (repo.files.length) await Source.bulkWrite(repo.files.map((x) => ({
      updateOne: { filter: { repoId, path: x.path }, update: { userId, content: x.content }, upsert: true },
    })));
    await Source.deleteMany({ repoId, path: { $nin: repo.files.map((x) => x.path) } });
    return repoId;
  },
  async source(userId, id, path) {
    const d = await Source.findOne({ userId, repoId: id, path });
    return d ? d.content ?? "" : null;
  },
  async list(userId) {
    const docs = await Model.find({ userId }, { fullName: 1 }).sort({ updatedAt: -1 }).limit(50);
    return docs.map((d) => ({ id: String(d._id), fullName: d.fullName }));
  },
  async get(userId, id) {
    if (!mongoose.isValidObjectId(id)) return null;
    const d: any = await Model.findOne({ _id: id, userId }).lean();
    return d && { id, fullName: d.fullName, branch: d.branch, commit: d.commit, skipped: d.skipped, files: d.files };
  },
};

export const MAX_FILES = 80;
const ignored = /(^|\/)(node_modules|dist|build|vendor|coverage|\.git|__pycache__)\/|\.min\.js$|\.d\.ts$/;
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

async function github(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": "devpilot-ai" }, redirect: "error", signal: AbortSignal.timeout(15_000) });
  if (res.status === 403 || res.status === 429) throw fail(429, "GitHub rate limit reached. Try again later.");
  if (res.status === 404) throw fail(404, "Public repository not found");
  if (!res.ok) throw fail(502, "GitHub request failed");
  return res;
}

export async function importRepo(owner: string, name: string): Promise<Repo> {
  const api = `https://api.github.com/repos/${owner}/${name}`;
  const meta: any = await (await github(api)).json();
  if (meta.private) throw fail(403, "Only public repositories are supported");
  const tree: any = await (await github(`${api}/git/trees/${encodeURIComponent(meta.default_branch)}?recursive=1`)).json();
  const blobs = tree.tree.filter((f: any) => f.type === "blob");
  const picked = blobs
    .filter((f: any) => f.mode !== "120000" && f.size <= 100_000 && !ignored.test(f.path) && languageOf(f.path))
    .slice(0, MAX_FILES);
  const files: File[] = [];
  for (let i = 0; i < picked.length; i += 8) {
    files.push(...await Promise.all(picked.slice(i, i + 8).map(async (f: any) => {
      const path = f.path.split("/").map(encodeURIComponent).join("/");
      const res = await github(`https://raw.githubusercontent.com/${owner}/${name}/${tree.sha}/${path}`);
      const content = await res.text();
      return { ...(await analyze(f.path, content)), content };
    })));
  }
  return { fullName: meta.full_name, branch: meta.default_branch, commit: tree.sha, skipped: blobs.length - files.length, files };
}

const input = z.object({
  repository: z.string().trim()
    .transform((v) => v.replace(/^https:\/\/github\.com\//, "").replace(/(\.git)?\/?$/, ""))
    .pipe(z.string().regex(/^[A-Za-z0-9-]+\/(?!\.\.?$)[\w.-]+$/, "Use owner/name or a GitHub URL")),
});

export function repoRouter(store: RepoStore, importer = importRepo) {
  const router = Router();
  router.post("/", async (req, res) => {
    const [owner, name] = input.parse(req.body).repository.split("/");
    const id = await store.save(res.locals.userId, await importer(owner, name));
    res.status(201).json({ success: true, data: { id } });
  });
  router.get("/", async (_req, res) => { res.json({ success: true, data: await store.list(res.locals.userId) }); });
  router.get("/:id", async (req, res) => {
    const repo = await store.get(res.locals.userId, req.params.id);
    if (!repo) throw fail(404, "Repository not found");
    res.json({ success: true, data: repo });
  });
  router.get("/:id/source", async (req, res) => {
    const path = z.string().min(1).max(500)
      .refine((p) => !p.startsWith("/") && !p.split("/").includes(".."), "Invalid path").parse(req.query.path);
    const content = await store.source(res.locals.userId, String(req.params.id), path);
    if (content === null) throw fail(404, "Source not stored. Re-import this repository.");
    res.json({ success: true, data: { path, content } });
  });
  return router;
}
