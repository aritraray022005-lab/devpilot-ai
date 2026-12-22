import { it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { repoRouter, type RepoStore } from "../src/repos.js";

it("returns complete source only to its owner and rejects bad paths", async () => {
  const content = "line 1\n  line 2\n";
  const store = { source: async (u: string, id: string, p: string) => (u === "owner" && id === "r" && p === "a.js" ? content : null) } as RepoStore;
  const app = express();
  app.use((req, res, next) => { res.locals.userId = req.headers["x-user"]; next(); }, repoRouter(store));
  app.use((e: any, _q: any, res: any, _n: any) => res.status(e.name === "ZodError" ? 400 : e.status ?? 500).end());
  const get = (user: string, path: string) => request(app).get("/r/source").query({ path }).set("x-user", user);
  expect((await get("owner", "a.js").expect(200)).body.data.content).toBe(content);
  await get("intruder", "a.js").expect(404);
  await get("owner", "missing.js").expect(404);
  await get("owner", "../.env").expect(400);
});
