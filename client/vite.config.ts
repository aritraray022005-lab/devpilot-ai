import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({ plugins: [react(), tailwind()], server: { port: 5173, strictPort: true, proxy: Object.fromEntries(["/api", "/health"].map((p) => [p, process.env.API_URL || "http://localhost:4000"])) } });
