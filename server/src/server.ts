import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import winston from "winston";
import { z } from "zod";
import { createApp } from "./app.js";
import { mongoStore } from "./store.js";
import { mongoRepos } from "./repos.js";
import { chatRouter, mongoChat } from "./chat.js";
import { gemini } from "./llm.js";

// server/.env wins over the root .env; real environment variables win over both.
dotenv.config({ quiet: true, path: ["../.env", "../../.env"].map((p) => fileURLToPath(new URL(p, import.meta.url))) });
const logger = winston.createLogger({ format: winston.format.json(), transports: [new winston.transports.Console()] });
const env = z.object({
  MONGODB_URI: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  CLIENT_ORIGIN: z.url().default("http://localhost:5173"),
  PORT: z.coerce.number().default(4000),
}).safeParse(process.env);

if (!env.success) {
  logger.error(`Configuration error, see .env.example\n${z.prettifyError(env.error)}`);
  process.exit(1);
}
const e = env.data;
try { await mongoose.connect(e.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 }); }
catch (err) { logger.error(`Cannot reach MongoDB. Check MONGODB_URI. ${err instanceof Error ? err.message : ""}`); process.exit(1); }
const server = createApp(mongoStore,
  { accessSecret: e.JWT_ACCESS_SECRET, refreshSecret: e.JWT_REFRESH_SECRET, origin: e.CLIENT_ORIGIN, ready: () => mongoose.connection.readyState === 1 },
  (err) => logger.error(err instanceof Error ? err.stack : String(err)), mongoRepos,
  chatRouter(mongoRepos, mongoChat, gemini(process.env.GEMINI_API_KEY,
    process.env.GEMINI_CHAT_MODEL || "gemini-3.8-flash", process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001")),
).listen(e.PORT, () => logger.info(`API listening on ${e.PORT}`));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close(() => void mongoose.disconnect()));
}
