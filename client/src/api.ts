import axios, { isAxiosError } from "axios";

interface Tokens { accessToken: string; refreshToken: string }
export const http = axios.create({ baseURL: "/api/v1", timeout: 10_000 });
// Held in memory only, so scripts can't read them from storage. A reload signs the user out.
let tokens: Tokens | null = null;
let refreshing: Promise<void> | null = null;
export const signedIn = () => tokens !== null;
export const clearSession = () => { tokens = null; };

export async function authenticate(mode: "login" | "register", body: object) {
  tokens = (await http.post(`/auth/${mode}`, body)).data.data;
}
export async function logout() {
  try { await http.post("/auth/logout"); } finally { clearSession(); }
}
http.interceptors.request.use((c) => {
  if (tokens) c.headers.Authorization = `Bearer ${tokens.accessToken}`;
  return c;
});
http.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const isAuthCall = /\/auth\/(login|register|refresh)/.test(config?.url ?? "");
  if (error.response?.status !== 401 || !tokens || isAuthCall || config.retried) throw error;
  // One shared refresh: the server rotates tokens, so parallel refreshes would fail.
  refreshing ??= http.post("/auth/refresh", { refreshToken: tokens.refreshToken })
    .then((r) => { tokens = r.data.data; })
    .catch((e) => { clearSession(); throw e; })
    .finally(() => { refreshing = null; });
  await refreshing;
  return http({ ...config, retried: true });
});
export const errorText = (e: unknown) =>
  (isAxiosError(e) && e.response?.data?.error?.message) || "Couldn’t reach the server. Try again.";
