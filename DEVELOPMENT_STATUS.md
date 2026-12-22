# Status
## Completed
Auth API; React sign-in, registration, protected dashboard, token refresh; Compose with Nginx. Public GitHub import with Tree-sitter analysis (JS, TS, Python). Stored source with per-file code viewer. Repository chat (RAG) with Gemini.
## Pending, in order
1. Verify against real MongoDB (`docker compose up --build`); add a MongoDB integration test.
2. GitHub OAuth, private repositories, background import.
3. AI review, ML service, test generation and execution, impact, analytics, workers, CI, AWS docs.
## Known limitations
Page reload signs the user out. No forgot-password, role checks or linting. Docker not run in the build environment.
## Tests
Server: 8 tests, client: 1. Chat checked end to end on real MongoDB with a fake model. Live Gemini, Docker and browser UI not tested.
## Environment
JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (see .env.example).
