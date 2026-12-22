# DevPilot AI (foundation release)

Authentication API: Express, TypeScript, MongoDB.

## Run
1. `cp .env.example .env`
2. Set both secrets to different values from `openssl rand -hex 32`.
3. `docker compose up --build` (app on http://localhost:5173, API on port 4000)

Tests: `cd server && npm ci && npm test` (in-memory user store, no MongoDB needed).

## API (`/api/v1`)
| Method | Path | Input |
|---|---|---|
| POST | /auth/register | name, email, password |
| POST | /auth/login | email, password |
| POST | /auth/refresh | refreshToken |
| POST | /auth/logout | Bearer access token |
| GET | /users/me | Bearer access token |

## Not built yet
GitHub OAuth and import, indexing, code intelligence, RAG chat, review, ML service,
test generation, impact analysis, analytics, Redis/BullMQ, CI, AWS guide.

Client development: `cd client && npm ci && npm run dev`. Tests: `npm test`.

## Repositories
`POST /api/v1/repositories` {repository: "owner/name"}, `GET /api/v1/repositories`, `GET /api/v1/repositories/:id` (Bearer token).
Public repositories only; first 80 JS/TS/Python files up to 100 KB; GitHub allows about 60 anonymous API calls an hour.

## Source viewer
`GET /api/v1/repositories/:id/source?path=` returns one file to its owner. Repositories imported before this release must be imported again to store their source.

## Repository chat
Set `GEMINI_API_KEY` in `.env`, run `docker compose up --build`, select a repository, click "Index for chat", then ask.
Source code is sent to Google. Free-tier data may be used to improve Google products, so don't index sensitive code.

Endpoints under `/api/v1/chat/repositories/:repoId` (Bearer token): `GET|POST /index`, `GET|POST /conversations`,
`GET|DELETE /conversations/:id`, `POST /conversations/:id/messages` {question}.

Retrieval is cosine similarity computed in Node over that user's chunks, so no Atlas is needed. It suits the 80-file import limit.
Limits: secret detection is pattern-based; prompt-injection defences reduce but don't remove the risk; citations show which chunks
were cited, not that the answer is correct; indexing runs inside the request (click again to resume after a rate limit).

## File actions
Open a file to Explain, Find bugs, Write tests or Refactor (`POST /api/v1/chat/repositories/:repoId/assist` {path, task}). Needs `GEMINI_API_KEY`, no indexing. The session is kept in sessionStorage so a reload stays signed in.
