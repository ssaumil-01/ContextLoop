# Nexus — AI-Augmented Project Management Platform

> A full-stack, AI-native project management platform that unifies Kanban execution, implementation roadmaps, analytics, context-aware AI chat, an autonomous task-generation agent, and GitHub-integrated code intelligence — all powered by a shared retrieval-augmented memory over tasks, plans, and source code.

Built with **React (Vite) · Express · TanStack Query · TypeScript · Supabase · Drizzle · Qdrant · LangGraph**.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database & Migrations](#database--migrations)
- [Project Structure](#project-structure)
- [Available Scripts](#available-scripts)
- [AI & RAG Design](#ai--rag-design)
- [GitHub Integration](#github-integration)
- [Roles & Permissions](#roles--permissions)
- [Known Limitations](#known-limitations)
- [Further Reading](#further-reading)

---

## Overview

Modern software teams juggle three disconnected surfaces — an **issue tracker**, an **AI assistant**, and the **code repo**. Context never flows between them: AI assistants hallucinate task names, task generators produce duplicate work, and commits don't close tickets.

**Nexus** fixes this by giving its chat, its task-generation agent, and its Kanban board a **single retrieval-augmented memory** spanning the project's tasks, implementation plan, and GitHub source code — and by letting the code repository **write back** into the board through webhook-driven commit-to-task matching.

---

## Key Features

| Module | Capabilities |
| --- | --- |
| **Auth** | Supabase email/password, Google OAuth, invite-based onboarding |
| **Projects & Dashboard** | Project CRUD, role-based access, 2-step create flow (metadata → roadmap) |
| **Kanban Board** | Drag-and-drop with `@dnd-kit`, optimistic updates, task event log, realtime sync |
| **AI Chat** | Multi-provider runtime, rate limiting, RAG context over board + roadmap + code |
| **Architect Agent** | LangGraph state machine: **Planner → Critic → Finalizer** with Zod-validated output |
| **Roadmap** | AI-generated or manual markdown plans, inline section edits, per-phase regeneration, version history |
| **Insight Analytics** | Completion metrics, distribution charts, burndown, AI-generated PM narrative |
| **Team Collaboration** | Email invites, 7-day token expiry, claim-on-signup, owner/admin/member roles |
| **GitHub Integration** | OAuth repo connect, file indexing, webhook reindex, commit-to-task auto-close |

---

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│  Client (React + Vite, React Router, TanStack Query,     │
│          Zustand for UI state)                            │
└──────────────────────────────────────────────────────────┘
                         │ fetch /api/* (superjson)
                         ▼
┌──────────────────────────────────────────────────────────┐
│  Express API (server/routes → server/modules/*)          │
│  projects · kanban · chat · agent · roadmap · insight    │
│  invites · github                                        │
└──────────────────────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────────┐
        ▼                ▼                    ▼
┌──────────────┐  ┌──────────────┐   ┌───────────────────┐
│  Drizzle ORM │  │ AI Providers │   │  Qdrant Vector DB │
│  Postgres    │  │ OpenAI/Gemini│   │  tasks · roadmap  │
│  (Supabase)  │  │   Anthropic  │   │  · code_chunks    │
└──────────────┘  └──────────────┘   └───────────────────┘
        │
        ▼
┌──────────────────────┐       ┌─────────────────────────┐
│ Supabase Realtime    │       │ GitHub OAuth + Webhook  │
│ (tasks table)        │       │ (reindex + commit match)│
└──────────────────────┘       └─────────────────────────┘
```

---

## Tech Stack

**Framework & Language**
- React 19 + Vite 7 (client), React Router 7
- Express 5 (API server), Zod request validation, superjson responses
- TypeScript (strict mode)

**UI & State**
- Tailwind CSS 4, shadcn/ui, Radix primitives
- Framer Motion (page transitions)
- TanStack Query (server data), Zustand + persist (UI state only)
- Sonner (toasts), Recharts (analytics)

**Data & Storage**
- PostgreSQL (Supabase)
- Drizzle ORM + drizzle-kit migrations
- Qdrant (vector DB, 3 collections)

**AI Runtime**
- OpenAI / Gemini / Anthropic (configurable via `AI_PROVIDER`)
- `@langchain/langgraph` for agent state machine
- Gemini `gemini-embedding-001` for embeddings (768-dim)

**Integrations**
- `@octokit/rest` for GitHub API
- Nodemailer (SMTP) for invitation emails
- Supabase SSR for auth, Supabase Realtime for live task sync

---

## Getting Started

### Prerequisites

- Node.js ≥ 20
- PostgreSQL database (Supabase recommended)
- Qdrant instance (local Docker or Qdrant Cloud)
- At least one AI provider API key (OpenAI, Gemini, or Anthropic)
- GitHub OAuth app (optional, required for GitHub integration)

### Installation

```bash
# Clone and install dependencies
git clone <repo-url>
cd <repo-folder>
npm install

# Configure environment (see next section)
cp .env.example .env   # then fill in values

# Run migrations
npm run db:migrate

# Start Vite (port 3000) + Express API (port 3001), or use start:all
npm run dev

# In two more terminals: the background workers
npm run queue:worker   # GitHub indexing
npm run ai:worker      # AI chat replies
```

Visit [http://localhost:3000](http://localhost:3000) to access the app. In development Vite proxies `/api` and `/auth/callback` to Express, so the browser only ever uses port 3000.

### One-shot development startup

`npm run start:all` runs a preflight script that:

1. Loads `.env`
2. Checks database connectivity, Qdrant reachability, and AI key presence
3. Runs pending Drizzle migrations
4. Starts both workers and `npm run dev` (Vite + Express)
5. Waits for `/api/health`, then calls `/api/rag/backfill` to sync task vectors into Qdrant

---

## Environment Variables

Every variable is listed and explained in [.env.example](.env.example): copy it to `.env` and fill it in. Vite exposes only `VITE_*` variables to the browser, so only public values may use that prefix. Optional `PORT` sets the Express port (default 3001 in development, 3000 in production).

### Core (required)

```env
DATABASE_URL=postgresql://...
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

### AI Provider

Select a provider and fill the matching block:

**OpenAI**
```env
AI_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_CHAT_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

**Gemini (OpenAI-compatible endpoint)**
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_CHAT_MODEL=gemini-3.1-flash-lite
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
```

**Anthropic**
```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_CHAT_MODEL=claude-sonnet-4-6
ANTHROPIC_BASE_URL=https://api.anthropic.com/v1
```

**Common AI tuning**
```env
AI_TIMEOUT_MS=30000
AI_MAX_RETRIES=2
CHAT_RATE_LIMIT_REQUESTS=20
CHAT_RATE_LIMIT_WINDOW_MINUTES=1
```

### Vector DB (Qdrant)

```env
QDRANT_URL=http://localhost:6333
QDRANT_API_KEY=
EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_DIMENSIONS=768
GEMINI_API_KEY=...   # also required for embeddings, even when AI_PROVIDER != gemini
```

### GitHub Integration (optional)

```env
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GITHUB_OAUTH_REDIRECT_URL=   # optional override
GITHUB_WEBHOOK_SECRET=...
APP_BASE_URL=https://your-app.com
VITE_APP_URL=https://your-app.com
```

### Invite Email (optional — graceful fallback to link copy if absent)

```env
SMTP_HOST=smtp.example.com
SMTP_USER=...
SMTP_PASS=...
SMTP_PORT=587
SMTP_SECURE=false
INVITE_EMAIL_FROM=noreply@yourdomain.com
```

---

## Database & Migrations

The schema lives in [server/core/db/schema.ts](server/core/db/schema.ts) and is version-controlled via Drizzle migrations in [drizzle/](drizzle/).

- **18 tables**: users, projects, project_members, project_invitations, tasks, task_dependencies, task_events, chat_messages, chat_message_metrics, chat_rate_limits, agent_generations, implementation_plans, github_connections, github_indexed_files, github_webhook_events, indexing_jobs, github_task_matches, ai_evaluations
- **13 migrations** (0000 → 0012)

```bash
npm run db:generate   # generate a new migration from schema changes
npm run db:migrate    # apply pending migrations
npm run db:studio     # open Drizzle Studio GUI
```

---

## Project Structure

```
client/                         # React app (Vite)
├── index.html · vite.config.ts
└── src/
    ├── App.tsx                 # All routes (React Router) + route guards
    ├── pages/                  # One file per page
    ├── modules/<feature>/      # api.ts (typed fetch wrappers) · hooks/ · components/
    ├── components/             # layout · routing · shared · ui (shadcn)
    ├── stores/                 # Zustand: ui-store, projects-store (UI state only)
    └── lib/                    # api client (superjson), QueryClient, Supabase browser client
server/                         # Express API
├── index.ts · app.ts · env.ts
├── routes/                     # URL → auth/role guard → Zod → action
├── middleware/auth.ts          # Session refresh, requireAuth, requireRole
├── modules/<feature>/          # Business logic (actions, architect, rag, github, invites…)
├── core/                       # db (Drizzle schema + queries) · auth · ai · queue · redis
└── lib/                        # Request context, Supabase server client, after(), HTTP helpers
shared/                         # types/ + schemas/ (Zod) used by client and server
scripts/                        # ai-worker.ts · github-worker.ts · start-all.mjs
drizzle/                        # SQL migrations + snapshots
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Vite (3000) + Express API (3001) |
| `npm run build` | Build the client into `client/dist` |
| `npm run start` | Express in production mode: API + built client on `PORT` (default 3000) |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | TypeScript check for server and client |
| `npm test` | Run the Vitest suite |
| `npm run queue:worker` | GitHub indexing worker |
| `npm run ai:worker` | AI chat worker |
| `npm run db:generate` | Generate Drizzle migration from schema |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run start:all` | Preflight + migrate + dev + RAG backfill |

---

## AI & RAG Design

**Three Qdrant collections**, each with domain-specific payload indexes:

| Collection | Payload indexes | Source |
| --- | --- | --- |
| `tasks` | `project_id`, `status`, `priority` | Task title + description + tags |
| `roadmap` | `project_id`, `phase`, `section_type`, `version` | Parsed plan sections |
| `code_chunks` | `project_id`, `filepath`, `language` | 150-line chunks with 20-line overlap |

**Embeddings**: Gemini `gemini-embedding-001` via native `embedContent` endpoint (see [server/core/ai/embedding.ts](server/core/ai/embedding.ts)).

**Chat context assembly** (per message):
1. Full board snapshot (all tasks grouped by status)
2. Top-k relevant roadmap sections
3. Top-k relevant code chunks
4. Injected into system prompt → OpenAI-compatible `/chat/completions`
5. Response + telemetry persisted to `chat_message_metrics`

**Architect Agent** ([server/modules/architect/graph.ts](server/modules/architect/graph.ts)):
- Retrieves top-15 tasks, top-6 code chunks, active plan
- Graph nodes: **Planner → Critic → (revision loop, max 2 iterations) → Finalizer**
- Output strictly validated by Zod schema before persistence

---

## GitHub Integration

**OAuth flow**: `/api/auth/github/start` → GitHub authorize → `/api/auth/github/callback` → token saved in `github_connections`.

**Indexing pipeline**:
- Fetch repo tree from default branch
- Filter files (allowlist + size/directory constraints)
- Chunk line-wise (150 lines, 20 overlap)
- Embed and upsert into `code_chunks` collection
- Record per-file SHA in `github_indexed_files` for incremental sync

**Webhook flow** (`POST /api/webhooks/github`):
- HMAC SHA256 signature verification
- Handle `push` events only
- A delivery record (duplicates ignored), then an incremental job on the `github-indexing` queue (503 if the queue is down so GitHub retries). The worker does:
  - Reindex changed/added files
  - Remove deleted files from vector + index tables
  - Run **commit-to-task matcher**: sends commit message + changed files + open tasks to LLM, expects strict JSON `{taskIds: []}`, validates returned IDs against open task set before applying updates

---

## Roles & Permissions

**Role hierarchy**: `owner > admin > member`

**Enforcement helpers** ([server/core/auth](server/core/auth)), plus route guards in [server/middleware/auth.ts](server/middleware/auth.ts) that answer 401/403:
- `getMembership(userId, projectId)`
- `hasRole(actualRole, minimumRole)`
- `requireRole(userId, projectId, minimumRole)`

Enforced on every project endpoint. See [Known Limitations](#known-limitations) for current gaps.

---

## Known Limitations

Known issues, **not fixed yet**:

- `GET /api/rag/backfill` needs no login.
- Task update/move/delete check the role on the URL's project but the query matches only the task id (cross-project edits possible with a known task id).
- GitHub OAuth start/callback do not check project membership.
- Chat job status does not check that the job belongs to the project.
- `/auth/callback` does not validate `next` (likely open redirect) and sends errors to `/auth/auth-code-error`, which does not exist.
- Google-only users never get a `users` row (likely blocks project creation unless a database trigger exists).
- `npm run lint` reports 5 errors.
- The client bundle is a single ~2 MB file (no route-level code splitting yet).

---

## Further Reading

- [Project_details/implementation.md](Project_details/implementation.md) — full end-to-end technical reference
- [Project_details/progress.md](Project_details/progress.md) — code-synced progress snapshot
- [presentation.md](presentation.md) — 15-slide technical presentation

---

## License

Private / internal project.
