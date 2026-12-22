import { it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { analyze } from "../src/analyze.js";
import { repoRouter, type RepoStore } from "../src/repos.js";

it("extracts symbols and imports from TypeScript and Python", async () => {
  const ts = await analyze("a.ts", "import x from 'y';\nclass A { run() {} }\nconst f = () => 1;");
  expect(ts.symbols.map((s) => s.name)).toEqual(["A", "run", "f"]);
  expect(ts.imports).toHaveLength(1);
  const py = await analyze("b.py", "import os\ndef go():\n  pass");
  expect(py.symbols[0]).toMatchObject({ name: "go", line: 2 });
});

it("rejects input that is not a GitHub repository", async () => {
  const app = express();
  app.use(express.json(), repoRouter({} as RepoStore, async () => { throw new Error("must not run"); }));
  app.use((e: any, _q: any, res: any, _n: any) => res.status(e.name === "ZodError" ? 400 : 500).end());
  for (const repository of ["http://169.254.169.254/x", "a/..", "a/b/c"]) await request(app).post("/").send({ repository }).expect(400);
});
