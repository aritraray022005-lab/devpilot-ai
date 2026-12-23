import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import type { UserStore } from "./store.js";
import { repoRouter, type RepoStore } from "./repos.js";

export interface Config { accessSecret: string; refreshSecret: string; origin: string; ready?: () => boolean }

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const email = z.email().transform((v) => v.toLowerCase());
const password = z.string().min(8).refine((v) => Buffer.byteLength(v) <= 72, "Password is too long");
const register = z.object({ name: z.string().trim().min(1).max(80), email, password });
const login = z.object({ email, password });
const refresh = z.object({ refreshToken: z.string().min(1) });
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const dummyHash = bcrypt.hashSync("not-a-real-password", 12);

export function createApp(store: UserStore, cfg: Config, log: (e: unknown) => void = () => {}, repos?: RepoStore, chat?: express.Router) {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet(), cors({ origin: cfg.origin }), express.json({ limit: "10kb" }));
  app.get("/health", (_req, res) => { const ok = cfg.ready?.() ?? true; res.status(ok ? 200 : 503).json({ success: ok }); });
  app.use("/api/v1/auth", rateLimit({ windowMs: 15 * 60_000, limit: 50 }));

  const sign = (id: string) => ({
    accessToken: jwt.sign({ sub: id }, cfg.accessSecret, { expiresIn: "15m" }),
    refreshToken: jwt.sign({ sub: id, jti: randomUUID() }, cfg.refreshSecret, { expiresIn: "7d" }),
  });
  const subject = (token: string, secret: string) => {
    try {
      return (jwt.verify(token, secret, { algorithms: ["HS256"] }) as { sub: string }).sub;
    } catch { throw new HttpError(401, "Invalid or expired token"); }
  };
  const auth: RequestHandler = (req, res, next) => {
    res.locals.userId = subject(req.headers.authorization?.replace(/^Bearer /, "") ?? "", cfg.accessSecret);
    next();
  };

  app.post("/api/v1/auth/register", async (req, res) => {
    const body = register.parse(req.body);
    const user = await store.create(body.name, body.email, await bcrypt.hash(body.password, 12));
    if (!user) throw new HttpError(409, "Email already registered");
    const tokens = sign(user.id);
    await store.setRefresh(user.id, sha(tokens.refreshToken));
    res.status(201).json({ success: true, data: tokens });
  });
  app.post("/api/v1/auth/login", async (req, res) => {
    const body = login.parse(req.body);
    const user = await store.findByEmail(body.email);
    const ok = await bcrypt.compare(body.password, user?.passwordHash ?? dummyHash);
    if (!user || !ok) throw new HttpError(401, "Invalid email or password");
    const tokens = sign(user.id);
    await store.setRefresh(user.id, sha(tokens.refreshToken));
    res.json({ success: true, data: tokens });
  });
  app.post("/api/v1/auth/refresh", async (req, res) => {
    const { refreshToken } = refresh.parse(req.body);
    const id = subject(refreshToken, cfg.refreshSecret);
    const tokens = sign(id);
    const swapped = await store.swapRefresh(id, sha(refreshToken), sha(tokens.refreshToken));
    if (!swapped) throw new HttpError(401, "Refresh token was revoked");
    res.json({ success: true, data: tokens });
  });
  app.post("/api/v1/auth/logout", auth, async (_req, res) => {
    await store.setRefresh(res.locals.userId, null);
    res.json({ success: true, data: null });
  });
  app.get("/api/v1/users/me", auth, async (_req, res) => {
    const user = await store.findById(res.locals.userId);
    if (!user) throw new HttpError(404, "User not found");
    res.json({ success: true, data: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });

  if (repos) app.use("/api/v1/repositories", auth, repoRouter(repos));
  if (chat) app.use("/api/v1/chat", auth, chat);
  app.use((_req, _res) => { throw new HttpError(404, "Route not found"); });
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = err instanceof z.ZodError ? 400 : (err.status ?? 500);
    if (status >= 500) log(err);
    const message = err instanceof z.ZodError ? z.prettifyError(err) : status >= 500 && ![502, 503].includes(err.status) ? "Internal server error" : err.message;
    res.status(status).json({ success: false, error: { message } });
  };
  app.use(onError);
  return app;
}
