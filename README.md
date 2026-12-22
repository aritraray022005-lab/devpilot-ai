# DevPilot AI

> Your AI-powered software engineering intelligence platform.

DevPilot AI is an AI-assisted software engineering workspace that helps developers understand, explore and interact with their codebases.

It combines repository analysis, syntax-aware source exploration and Gemini-powered repository chat to make working with unfamiliar codebases easier.

## Features

### 1. Authentication and User Management
- User registration and login.
- JWT-based authentication.
- Protected API endpoints.
- Access and refresh token handling.

### 2. GitHub Repository Integration
- Import public GitHub repositories using `owner/repository`.
- Retrieve repository source files.
- Repository-specific ownership checks.
- Import support for JavaScript, TypeScript and Python files.

**Current limitation:** Public repositories only. Import is limited to 80 eligible source files, with individual file size limits.

### 3. Codebase Intelligence
- Tree-sitter-based source analysis.
- Syntax-aware code exploration.
- Symbol identification.
- Import inspection.
- Source navigation with line numbers.
- Syntax-highlighted code viewer.

### 4. AI-Powered Repository Chat
- Gemini-powered question answering.
- Retrieval-Augmented Generation (RAG).
- Source-code chunking and embeddings.
- Cosine-similarity-based retrieval.
- Repository-specific conversation context.
- Source references in AI responses.

### 5. AI File Assistance

Available file-level AI actions:

- **Explain:** Understand source code and its functionality.
- **Find Bugs:** Ask AI to identify potential problems.
- **Write Tests:** Generate test suggestions for source files.
- **Refactor:** Request code improvement suggestions.

These are AI-generated suggestions, not guaranteed corrections.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| Code analysis | Tree-sitter |
| AI provider | Google Gemini API |
| Retrieval | Embeddings and cosine similarity |
| Deployment environment | Docker, Docker Compose, Nginx |

## Architecture

```text
Developer
    |
    v
React + TypeScript Frontend
    |
    v
Express + TypeScript API
    |
    +------------------+
    |                  |
    v                  v
 MongoDB           GitHub API
    |
    v
Repository Source and
Conversation Storage
    |
    v
Code Chunking
    |
    v
Gemini Embeddings
    |
    v
Cosine Similarity Retrieval
    |
    v
Gemini AI Response
    |
    v
Frontend
```

## Getting Started

### Prerequisites

- Docker Desktop
- Git
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/aritraray022005-lab/devpilot-ai.git

cd devpilot-ai
```

### 2. Configure environment variables

Create a `.env` file in the project root.

```env
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret

GEMINI_API_KEY=your_gemini_api_key
```

Generate two different JWT secrets. On Windows PowerShell, you can use:

```powershell
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()

$b1 = New-Object byte[] 32
$b2 = New-Object byte[] 32

$rng.GetBytes($b1)
$rng.GetBytes($b2)

$access = [Convert]::ToHexString($b1).ToLower()
$refresh = [Convert]::ToHexString($b2).ToLower()

$rng.Dispose()

Write-Host "JWT_ACCESS_SECRET=$access"
Write-Host "JWT_REFRESH_SECRET=$refresh"
```

Keep your `.env` file private. Never commit API keys or authentication secrets.

### 3. Start the application

```bash
docker compose up --build -d
```

### 4. Access DevPilot AI

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend health | http://localhost:4000/health |

### 5. Stop the application

```bash
docker compose down
```

This stops the containers without deleting the MongoDB data volume.

## Repository Chat Workflow

1. Register or sign in.
2. Import a public GitHub repository.
3. Select the imported repository.
4. Open the repository chat.
5. Select **Index for chat**.
6. Ask questions about the codebase.
7. Review the AI response and its source references.

Example question:

> Explain the complete flow of creating a blog post, from the React frontend to MongoDB.

## API Capabilities

The API is organized under `/api/v1`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register an account |
| POST | `/auth/login` | Authenticate |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Log out |
| GET | `/users/me` | Get authenticated user |
| POST | `/repositories` | Import a repository |
| GET | `/repositories` | List repositories |
| GET | `/repositories/:id` | Get repository details |
| GET | `/repositories/:id/source?path=` | Retrieve source file |

Repository chat and file-assistance endpoints are also available under `/api/v1/chat/repositories/:repoId`.

All protected endpoints require authentication.

## Testing

Run backend tests:

```powershell
cd server
npm ci
npm test
```

Run frontend tests:

```powershell
cd client
npm ci
npm test
```

The existing chat tests use a fake model for testing application behavior. They do not establish that live Gemini requests or every browser workflow work correctly.

## Security Considerations

- Keep JWT secrets and Gemini API keys on the backend.
- Never commit `.env` files.
- Treat imported source code as potentially sensitive.
- Repository indexing sends source-code content to Google's Gemini service.
- Review Google's API data-use terms before indexing private or confidential code.
- Secret detection is pattern-based and cannot guarantee that all credentials are removed.
- AI-generated code explanations and suggestions require human review.

## Current Development Status

| Feature | Status |
|---|---|
| Authentication | Implemented |
| Public GitHub import | Implemented |
| Repository source viewer | Implemented |
| Tree-sitter analysis | Implemented |
| Repository-aware RAG chat | Implemented |
| Gemini integration | Implemented in code; live integration needs verification |
| Explain / Find Bugs / Write Tests / Refactor | Implemented in code; individual workflows need verification |
| GitHub OAuth and private repositories | Planned |
| Background indexing | Planned |
| ML-based bug prediction | Planned |
| Automated test execution | Planned |
| Change impact analysis | Planned |
| Engineering analytics | Planned |
| Redis and BullMQ | Planned |
| AWS deployment guide | Planned |

## Roadmap

DevPilot AI is being developed incrementally.

Upcoming engineering goals include:

1. GitHub OAuth and private repository access.
2. Asynchronous repository indexing.
3. Advanced AI code review.
4. ML-based bug-risk prediction.
5. Automated test generation and isolated execution.
6. Dependency and change-impact analysis.
7. Software health analytics.
8. Background job processing.
9. CI/CD and cloud deployment.

## Author

**Aritra Ray**

GitHub: https://github.com/aritraray022005-lab

Project: https://github.com/aritraray022005-lab/devpilot-ai

---

*DevPilot AI — Making software engineering more intelligent, contextual and developer-focused.*
