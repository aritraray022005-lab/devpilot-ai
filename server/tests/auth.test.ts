import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import type { User, UserStore } from "../src/store.js";

function memoryStore(): UserStore {
  const users: (User & { refresh: string | null })[] = [];
  const byId = (id: string) => users.find((u) => u.id === id) ?? null;
  return {
    async create(name, email, passwordHash) {
      if (users.some((u) => u.email === email)) return null;
      const u = { id: String(users.length + 1), name, email, passwordHash, role: "user", refresh: null };
      users.push(u); return u;
    },
    findByEmail: async (email) => users.find((u) => u.email === email) ?? null,
    findById: async (id) => byId(id),
    async setRefresh(id, hash) { byId(id)!.refresh = hash; },
    async swapRefresh(id, a, b) {
      const u = byId(id); if (u?.refresh !== a) return false;
      u.refresh = b; return true;
    },
  };
}
const app = () => createApp(memoryStore(), { accessSecret: "a".repeat(32), refreshSecret: "r".repeat(32), origin: "http://localhost" });
const user = { name: "Dev", email: "dev@example.com", password: "password123" };

describe("auth", () => {
  it("registers, returns profile, rejects duplicates and bad passwords", async () => {
    const a = app();
    const r = await request(a).post("/api/v1/auth/register").send(user).expect(201);
    const me = await request(a).get("/api/v1/users/me").auth(r.body.data.accessToken, { type: "bearer" }).expect(200);
    expect(me.body.data.passwordHash).toBeUndefined();
    await request(a).post("/api/v1/auth/register").send(user).expect(409);
    await request(a).post("/api/v1/auth/login").send({ ...user, password: "wrong-password" }).expect(401);
  });
  it("rotates refresh tokens and revokes them on logout", async () => {
    const a = app();
    const first = (await request(a).post("/api/v1/auth/register").send(user)).body.data;
    const next = (await request(a).post("/api/v1/auth/refresh").send(first).expect(200)).body.data;
    await request(a).post("/api/v1/auth/refresh").send(first).expect(401);
    await request(a).post("/api/v1/auth/logout").auth(next.accessToken, { type: "bearer" }).expect(200);
    await request(a).post("/api/v1/auth/refresh").send(next).expect(401);
  });
  it("validates input and protects routes", async () => {
    await request(app()).post("/api/v1/auth/register").send({ email: "x" }).expect(400);
    await request(app()).get("/api/v1/users/me").expect(401);
  });
});
