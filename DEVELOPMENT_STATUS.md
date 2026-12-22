# Status
## Completed
Auth API; React sign-in, registration, protected dashboard, token refresh; Compose with Nginx. Public GitHub import with Tree-sitter analysis (JS, TS, Python). Stored source with per-file code viewer.
## Pending, in order
1. Verify against real MongoDB (`docker compose up --build`); add a MongoDB integration test.
2. GitHub OAuth, private repositories, background import.
3. Indexing, RAG chat, review, ML service, test generation and execution, impact, analytics, workers, CI, AWS docs.
## Known limitations
Page reload signs the user out. No forgot-password, role checks or linting. Docker not run in the build environment.
## Tests
Server: 6 tests, client: 1. Source storage checked end to end against a real MongoDB. Docker and browser rendering not checked.
## Environment
JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (see .env.example).
