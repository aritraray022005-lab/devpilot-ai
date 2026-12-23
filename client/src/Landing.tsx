import { Link } from "react-router-dom";
import { signedIn } from "./api";

const features = [
  ["Read the code", "Browse files with syntax highlighting and jump straight to any function or class."],
  ["Ask the repository", "Answers cite the files and line numbers they rely on, so you can check them."],
  ["Act on a file", "Explain it, look for bugs, draft unit tests or suggest a refactor."],
];
const steps = ["Import a public GitHub repository.", "Open a file, or index the repository for chat.", "Ask a question and follow the citations to the code."];

export default function Landing() {
  const to = signedIn() ? "/dashboard" : "/register";
  return (
    <div className="mx-auto max-w-5xl px-6">
      <header className="flex items-center gap-4 py-4">
        <strong className="mr-auto font-mono text-signal">devpilot</strong>
        <a href="#features" className="hidden text-muted sm:block">Features</a>
        <a href="#how" className="hidden text-muted sm:block">How it works</a>
        <Link to="/login">Sign in</Link>
      </header>
      <main>
        <section className="grid items-center gap-10 py-16 lg:grid-cols-2">
          <div>
            <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">Understand a codebase before you change it</h1>
            <p className="mt-4 text-base text-muted">DevPilot AI imports a GitHub repository and answers your questions with references to the exact lines.</p>
            <Link to={to} className="cta mt-6">{signedIn() ? "Open dashboard" : "Create free account"}</Link>
          </div>
          <figure className="card font-mono text-xs leading-6">
            <p className="text-muted">You</p><p>Where are refresh tokens rotated?</p>
            <p className="mt-3 text-muted">DevPilot</p><p>The refresh route swaps the stored hash, so an old token stops working. [S1]</p>
            <p className="mt-3 rounded-lg border border-line bg-ink px-3 text-signal">[S1] server/src/app.ts</p>
            <figcaption className="mt-3 font-sans text-muted">Example conversation</figcaption>
          </figure>
        </section>
        <section id="features" className="grid gap-4 py-10 md:grid-cols-3">
          {features.map(([title, body]) => <div key={title} className="card"><h2 className="font-semibold">{title}</h2><p className="mt-2 text-muted">{body}</p></div>)}
        </section>
        <section id="how" className="py-10">
          <h2 className="text-2xl font-semibold">How it works</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <p className="mt-6 text-muted">Built with React, TypeScript, Express, MongoDB, Tree-sitter and Google Gemini.</p>
        </section>
      </main>
      <footer className="border-t border-line py-6 text-muted">DevPilot AI. Code you index or analyse is sent to Google Gemini.</footer>
    </div>
  );
}
