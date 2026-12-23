# DevPilot AI

Import a public GitHub repository, read its code, and ask questions that are answered with line citations.

**Features:** accounts with rotating JWTs, repository import and symbol analysis, source viewer, repository chat, file actions (explain, bugs, tests, refactor).
**Stack:** React, Vite, Tailwind; Express, TypeScript, Mongoose; MongoDB; Gemini; Docker with Nginx.
**Layout:** `client/` (UI), `server/` (API and tests). The UI calls `/api/v1` on its own origin; Vite (dev) or Nginx (Docker) proxies it.

## Setup (Windows PowerShell)
Needs Node 22.12+, and MongoDB 7+ or Docker Desktop.

    Copy-Item .env.example .env
    notepad .env          # set both JWT secrets
    docker run -d --name devpilot-mongo -p 127.0.0.1:27017:27017 mongo:8   # skip if MongoDB is installed
    npm install

## Run
| Mode | Commands | URL |
|---|---|---|
| Development (hot reload) | `npm run dev` | http://localhost:5173 |
| Production, local | `npm run build` then `npm start` | http://localhost:5173 |
| Docker | `docker compose up --build -d` | http://localhost:8080 |

`npm start` serves the UI with Vite preview, for local checks. Deploy with Docker.

Docker: `docker compose build`, `up -d`, `ps`, `logs -f`, `down`. Data stays in the `mongo-data` volume; `down -v` deletes it. Docker uses its own database, separate from your local one.

## Tests
`npm test` (no MongoDB needed).

## Troubleshooting
- "Configuration error": `.env` is missing or a secret is shorter than 32 characters.
- "Cannot reach MongoDB": start MongoDB and check `MONGODB_URI`.
- Port in use: stop the other process. API: set `PORT` and `$env:API_URL="http://localhost:<port>"`. Docker: set `CLIENT_PORT` / `API_PORT`.
- AI errors: check `GEMINI_API_KEY` and the model names.

## API (`/api/v1`)
| Method | Path | Input |
|---|---|---|
| POST | /auth/register | name, email, password |
| POST | /auth/login | email, password |
| POST | /auth/refresh | refreshToken |
| POST | /auth/logout | Bearer access token |
| GET | /users/me | Bearer access token |

## Repositories
`POST /api/v1/repositories` {repository: "owner/name"}, `GET /api/v1/repositories`, `GET /api/v1/repositories/:id` (Bearer token).
Public repositories only; first 80 JS/TS/Python files up to 100 KB; GitHub allows about 60 anonymous API calls an hour.

## Source viewer
`GET /api/v1/repositories/:id/source?path=` returns one file to its owner. Repositories imported before this release must be imported again to store their source.

## Repository chat
Set `GEMINI_API_KEY` in `.env`, restart, select a repository, click "Index for chat", then ask.
Source code is sent to Google. Free-tier data may be used to improve Google products, so don't index sensitive code.

Endpoints under `/api/v1/chat/repositories/:repoId` (Bearer token): `GET|POST /index`, `GET|POST /conversations`,
`GET|DELETE /conversations/:id`, `POST /conversations/:id/messages` {question}.

Retrieval is cosine similarity computed in Node over that user's chunks, so no Atlas is needed. It suits the 80-file import limit.
Limits: secret detection is pattern-based; prompt-injection defences reduce but don't remove the risk; citations show which chunks
were cited, not that the answer is correct; indexing runs inside the request (click again to resume after a rate limit).

## File actions
Open a file to Explain, Find bugs, Write tests or Refactor (`POST /api/v1/chat/repositories/:repoId/assist` {path, task}). Needs `GEMINI_API_KEY`, no indexing. The session is kept in sessionStorage so a reload stays signed in.
