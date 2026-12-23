import { useState, type FormEvent } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authenticate, errorText, http, logout, signedIn } from "./api";
import Landing from "./Landing";
import Repositories from "./Repositories";

function AuthPage({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isNew = mode === "register";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await authenticate(mode, Object.fromEntries(new FormData(e.currentTarget)));
      navigate("/dashboard");
    } catch (err) { setError(errorText(err)); setBusy(false); }
  }
  return (
    <main className="mx-auto mt-16 max-w-sm px-6">
      <Link to="/" className="mb-8 block font-mono text-signal">devpilot</Link>
      <h1 className="text-2xl font-semibold">{isNew ? "Create your DevPilot account" : "Sign in to DevPilot"}</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {isNew && <label className="block">Name<input name="name" required maxLength={80} autoComplete="name" /></label>}
        <label className="block">Email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="block">Password<input name="password" type="password" required minLength={8} autoComplete={isNew ? "new-password" : "current-password"} /></label>
        {error && <p role="alert" className="whitespace-pre-line text-bad">{error}</p>}
        <button disabled={busy}>{isNew ? "Create account" : "Sign in"}</button>
        {busy && <p className="animate-pulse text-muted">Please wait…</p>}
      </form>
      <Link className="mt-6 inline-block text-signal underline" to={isNew ? "/login" : "/register"}>
        {isNew ? "I already have an account" : "Create an account"}
      </Link>
    </main>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const cache = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: async () => (await http.get("/users/me")).data.data, retry: false });
  async function signOut() {
    try { await logout(); } catch { /* local session is cleared either way */ }
    cache.clear(); navigate("/login");
  }
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-panel px-4 py-2">
        <strong className="font-mono text-signal">devpilot</strong>
        <span className="ml-auto text-muted">{me.data?.email}</span>
        <button className="quiet" onClick={signOut}>Sign out</button>
      </header>
      {me.isPending && <p className="p-4 text-muted">Loading your profile…</p>}
      {me.isError && <p role="alert" className="p-4">{errorText(me.error)} <button onClick={() => me.refetch()}>Retry</button></p>}
      {me.data && <Repositories name={me.data.name} />}
    </div>
  );
}

function Protected() {
  return signedIn() ? <Dashboard /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      <Route path="/dashboard" element={<Protected />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
