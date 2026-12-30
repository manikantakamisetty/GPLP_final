# PlacementPro — Role-Adaptive AI Career Acceleration, Per-User RAG & MCP Platform

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%200.115%2B-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20PostgreSQL%20%2B%20pgvector-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![MCP](https://img.shields.io/badge/Protocol-Model%20Context%20Protocol%20(SSE)-6366F1?style=flat-square)](https://modelcontextprotocol.io/)
[![OpenRouter](https://img.shields.io/badge/AI-OpenRouter%20LLM%20%26%20Embeddings-8B5CF6?style=flat-square)](https://openrouter.ai/)
[![Render](https://img.shields.io/badge/Deploy-Render%20Docker%20Blueprint-46E3B7?style=flat-square&logo=render)](https://render.com/)

> **PlacementPro** is an AI-powered, role-adaptive career preparation and placement readiness platform that personalizes roadmaps, study schedules, live course/job discovery, skill quizzes, open-source collaboration, and Retrieval-Augmented Generation (RAG) career mentoring—while exposing its career intelligence as live **Model Context Protocol (MCP)** tools.

---

## Table of Contents

1. [Problem Statement & Motivation](#1-problem-statement--motivation)
2. [Solution Overview & Key Innovations](#2-solution-overview--key-innovations)
3. [System Architecture](#3-system-architecture)
4. [Core Features by Track](#4-core-features-by-track)
5. [Technology Stack](#5-technology-stack)
6. [Database & Vector Schema](#6-database--vector-schema)
7. [API Reference & MCP Tools](#7-api-reference--mcp-tools)
8. [Project Structure](#8-project-structure)
9. [Local Development Setup](#9-local-development-setup)
10. [Production Deployment (Render + Zero Cold Start)](#10-production-deployment-render--zero-cold-start)
11. [Testing & Verification](#11-testing--verification)
12. [Security, Engineering Trade-offs & Future Roadmap](#12-security-engineering-trade-offs--future-roadmap)

---

## 1. Problem Statement & Motivation

Students and developers preparing for technical placements or career transitions face four recurring bottlenecks:

1. **One-size-fits-all platforms:** Early-stage learners need structured roadmaps, study schedules, and readiness checklists, whereas experienced engineers ("Veterans") need high-signal job matching, open-source/project collaborations, and skill benchmarking. Most platforms mix both into noisy dashboards.
2. **Stateless, generic AI chatbots:** Standard LLM wrappers forget a user's target domains, completed quizzes, saved courses, and posted projects—and risk leaking context if vector memory is not strictly partitioned per user.
3. **Disconnected learning & proof-of-work:** Completing courses, solving coding quizzes, shipping projects, and collaborating on repositories happen across separate tools with no unified, domain-wise credit system.
4. **Closed silos for AI agents:** Career platforms rarely expose structured user context, RAG retrieval, or live job search over open standards like the **Model Context Protocol (MCP)** for external AI clients.

**PlacementPro** solves all four in a single full-stack architecture.

---

## 2. Solution Overview & Key Innovations

| Innovation | How PlacementPro Implements It |
|---|---|
| **Role-Adaptive Onboarding & Workspace** | Users select **Beginner** or **Veteran** during onboarding alongside 1+ of **8 technical domains**, dynamically reconfiguring navigation, AI prompts, and opportunity feeds. |
| **Strict Per-User RAG Memory (`pgvector`)** | Every user's profile (`profile`), conversation turns (`chat`), and ingested notes (`knowledge`) are embedded into 1536-dimensional vectors and queried via `match_user_embeddings` scoped strictly to `user_email` + `global` knowledge—plus full isolated `user_state` injection. |
| **7-Tool Native MCP Server (`/mcp`)** | Mounted directly onto FastAPI via `MCPServer("PlacementPro").sse_app()`, enabling external MCP-compatible AI agents to search jobs, generate roadmaps, query RAG, ingest knowledge, search the web, inspect isolated user context, and generate domain quizzes. |
| **Live Web-Grounded AI Discovery** | Course recommendations and job/internship searches combine live **Remotive API** and **DuckDuckGo HTML** search results with OpenRouter JSON synthesis (`OPENROUTER_API_KEY2`). |
| **Granular Domain × Type Credit Ledger** | Independently tracks `quiz`, `collaboration`, and `project` credits across all 8 domains in `domain_credits` JSONB and automatically recomputes global totals. |
| **Resilient Multi-Layer Fallbacks** | Gracefully falls back to deterministic 1536-dim token-hash embeddings, curated local roadmaps/schedules/quizzes, and in-memory state stores if external LLM or Supabase endpoints are offline. |

---

## 3. System Architecture

### High-Level Component Architecture

```mermaid
flowchart LR
    U[User Browser / React SPA] -->|"/api/* & /health"| API[FastAPI Backend + Uvicorn]
    MCPClient[External AI / MCP Client] -->|"/mcp (SSE)"| MCP[MCPServer: PlacementPro]
    API --> Routers[Routers: auth, dashboard, rag, ai]
    MCP --> Services[Services: rag, ai_generator, web_search, user_context]
    Routers --> Services
    Services -->|"Chat & JSON Gen"| OR[OpenRouter Free LLMs]
    Services -->|"1536-dim Embeddings"| ORE[OpenRouter Nemotron Embed]
    Services -->|"Live Courses & Jobs"| Web[Remotive API & DuckDuckGo Search]
    Routers -->|"Profiles & user_state"| SB[(Supabase PostgreSQL)]
    Services -->|"Vector Search RPC"| PG[(Supabase pgvector: user_embeddings)]
    API -->|"Production Static Assets"| Static[Built Vite dist/ SPA]
```

### Per-User Isolated RAG & Memory Lifecycle

```mermaid
sequenceDiagram
    participant User as Authenticated User
    participant UI as React AppShell / Dashboard
    participant API as FastAPI (/api/rag & /api/user/state)
    participant Ctx as user_context.py
    participant Embed as OpenRouter Embeddings
    participant DB as Supabase (profiles + pgvector)
    participant LLM as OpenRouter Chat LLM

    User->>UI: Updates profile / completes quiz / saves roadmap
    UI->>API: PUT /api/user/state & POST /api/rag/profile
    API->>DB: Persist user_state JSONB in profiles
    API->>Embed: Generate 1536-dim vector
    API->>DB: Upsert profile vector in user_embeddings (user_email)

    User->>UI: Asks AI Career Assistant a question
    UI->>API: POST /api/rag/query (query, role, domains, user_email)
    API->>Ctx: Load isolated profile & user_state for user_email only
    API->>DB: RPC match_user_embeddings(query_vec, user_email, 5)
    API->>LLM: Prompt with strict user context + retrieved chunks
    LLM-->>API: Personalized career answer
    API->>DB: Store chat turn as doc_type="chat" embedding for user_email
    API-->>UI: Return answer, sources, provider, model
```

---

## 4. Core Features by Track

### Role-Adaptive Tracks

| Capability | Beginner Track | Veteran Track |
|---|---|---|
| **Primary Focus** | Structured skill building & placement readiness | High-signal opportunities, collaboration & benchmarking |
| **Navigation Tabs** | `Roadmap`, `Schedule`, `Checklist`, `Courses`, `Openings`, `Contribution`, `Quiz`, `Community` | `Openings`, `Collaboration`, `Quiz`, `Community` |
| **AI Roadmap Generator** | 3-phase progressive paths (`Foundations` → `Applied` → `Interview Ready`) | — |
| **AI Weekly Study Schedule** | Custom topic & weekly-hour study blocks synced with checklist tasks | — |
| **Job & Internship Matching** | Targets internships & entry-level (`0-1 yrs`) roles | Targets senior/specialist (`3+ yrs`) roles |
| **Project & Collab Hub** | Contribute to projects & submit work for credits | Post collaboration requests, review submissions & award credits |

### Shared Core Capabilities

1. **8-Domain Skill & Credit System:**
   - Supported domains: `Web Development`, `Machine Learning`, `Data Science`, `Cloud & DevOps`, `Cybersecurity`, `Mobile Development`, `UI/UX Design`, and `Embedded Systems`.
   - Tracks `quiz`, `collaboration`, and `project` credits per domain (`domain_credits`), plus aggregated `quiz_credits`, `collaboration_credits`, `project_credits`, and total `credits`.
2. **AI Practice Quiz Engine:**
   - Dynamically generates domain-, language-, and topic-specific multiple-choice questions with explanations.
   - Difficulty-weighted rewards: **Easy (`5` credits)**, **Moderate (`10` credits)**, **Hard (`20` credits)**.
3. **Full Workspace Persistence (`user_state`):**
   - Persists generated roadmaps, schedules, custom & schedule checklists, liked/applied courses, liked/applied openings, collaboration requests, completed quizzes, posted projects, and profile metadata across logins.
4. **Floating AI Career Assistant:**
   - Available across all dashboard views inside `AppShell`, powered by `/api/rag/query` with per-user embedding isolation.

---

## 5. Technology Stack

| Layer | Technologies Used | Purpose |
|---|---|---|
| **Frontend** | React `18.3.1`, TypeScript `5.6.3`, Vite `5.4.11`, Tailwind CSS `3.4.15`, `lucide-react` `0.460.0` | Responsive single-page dashboard, onboarding flow, and floating RAG assistant |
| **Backend API** | Python `3.11`, FastAPI `>=0.115.0`, Uvicorn `>=0.32.0`, Pydantic `>=2.9.0`, `httpx` `>=0.27.0` | REST endpoints, static SPA serving, and async/HTTP integrations |
| **AI & Embeddings** | OpenRouter API (`openrouter/free`, `nvidia/nemotron-3.5-embed-8b:free`), dual-key support (`OPENROUTER_API_KEY` + `OPENROUTER_API_KEY2`) | Career Q&A, structured JSON generation, and 1536-dim embeddings |
| **Database & Vectors** | Supabase (`supabase >=2.9.0`), PostgreSQL, `pgvector` extension | Auth/profile storage, `user_state` JSONB persistence, and cosine vector similarity RPC |
| **Agent Protocol** | Official Python `mcp >=1.1.0` SDK (`MCPServer`) | Exposes 7 career tools over SSE at `/mcp` |
| **Web Discovery** | Remotive public API + DuckDuckGo HTML search (`web_search.py`) | Real-time remote job openings and course discovery |
| **Testing & CI/CD** | `pytest >=8.3.0`, FastAPI `TestClient`, Multi-stage Docker, Render Blueprint (`render.yaml`), GitHub Actions | End-to-end API/MCP isolation tests and zero-cold-start deployment |

---

## 6. Database & Vector Schema

Defined in [`backend/supabase_schema.sql`](backend/supabase_schema.sql):

| Object | Type | Purpose |
|---|---|---|
| `public.profiles` | Table | Stores user identity (`email`, `full_name`, `password_hash`), `role` (`beginner` \| `veteran`), `domains` (`text[]`), credit counters, `domain_credits` (`jsonb`), and `user_state` (`jsonb`). |
| `public.rag_documents` | Table | Stores general career knowledge documents (`title`, `content`, `domain`). |
| `public.user_embeddings` | Table | Stores 1536-dim `vector(1536)` embeddings indexed by `user_email` (`idx_user_embeddings_email`) with `doc_type` constrained to `'profile' \| 'chat' \| 'knowledge'`. |
| `public.match_user_embeddings` | SQL RPC Function | Performs cosine distance (`<=>`) similarity search filtered strictly by `ue.user_email = match_user_email or ue.user_email = 'global'`. |

> **Per-User Isolation Guarantee:** Cross-user leakage is prevented at **both** the database query layer (`match_user_embeddings` + `get_user_full_context(user_email)`) and verified by automated isolation tests (`test_strict_user_a_vs_user_b_ai_and_mcp_isolation`).

---

## 7. API Reference & MCP Tools

### REST & Health Endpoints

| Method | Path | Router / File | Description |
|---|---|---|---|
| `GET` | `/health` | `app/main.py` | Service health, Supabase configuration status, and `/mcp` mount indicator |
| `POST` | `/api/auth/signup` | `app/routers/auth.py` | Register user (Supabase Auth + `profiles` or in-memory fallback) |
| `POST` | `/api/auth/login` | `app/routers/auth.py` | Authenticate user and return full profile + `user_state` |
| `POST` | `/api/onboarding/role` | `app/routers/auth.py` | Set track (`beginner` or `veteran`) |
| `POST` | `/api/onboarding/domains` | `app/routers/auth.py` | Save selected domains |
| `POST` | `/api/credits/award` | `app/routers/auth.py` | Award `quiz`, `collaboration`, or `project` credits to a specific domain |
| `GET` | `/api/user/state` | `app/routers/auth.py` | Retrieve persisted `user_state` JSONB by `email` |
| `PUT` | `/api/user/state` | `app/routers/auth.py` | Persist UI/AI/interaction state to `profiles.user_state` |
| `GET` | `/api/dashboard/beginner` | `app/routers/dashboard.py` | Default beginner track roadmap, schedule, checklist, and courses |
| `GET` | `/api/dashboard/veteran` | `app/routers/dashboard.py` | Default veteran track openings, standing, and OSS contributions |
| `POST` | `/api/ai/roadmap` | `app/routers/ai.py` | AI-generated 3-path learning roadmap |
| `POST` | `/api/ai/schedule` | `app/routers/ai.py` | AI-generated weekly study schedule |
| `POST` | `/api/ai/courses` | `app/routers/ai.py` | Web-grounded AI course recommendations |
| `POST` | `/api/ai/jobs` | `app/routers/ai.py` | Live domain-matched job & internship search |
| `POST` | `/api/ai/quiz` | `app/routers/ai.py` | AI-generated MCQ with difficulty-based credit value |
| `POST` | `/api/rag/query` | `app/routers/rag.py` | Per-user RAG query combining `user_context` + `pgvector` + OpenRouter |
| `POST` | `/api/rag/ingest` | `app/routers/rag.py` | Ingest and embed a knowledge document (`global` or per-user) |
| `POST` | `/api/rag/profile` | `app/routers/rag.py` | Embed user profile details (`doc_type="profile"`) for RAG retrieval |
| `SSE` | `/mcp` | `app/mcp_server.py` | Model Context Protocol Server-Sent Events endpoint |

### MCP Server Tools (`MCPServer("PlacementPro")`)

| Tool Name | Parameters | Description |
|---|---|---|
| `search_job_openings` | `domain`, `location` | Returns structured job openings matched to a domain and location. |
| `get_learning_roadmap` | `domain` | Returns a structured milestone roadmap for a target domain. |
| `query_career_rag` | `question`, `role`, `domains`, `user_email` | Queries the per-user `pgvector` RAG store and OpenRouter assistant. |
| `ingest_rag_knowledge` | `title`, `content`, `domain`, `user_email` | Embeds and stores a new career knowledge document. |
| `web_search` | `query`, `max_results` | Searches the live public web via DuckDuckGo for courses, jobs, and docs. |
| `get_user_career_context` | `user_email` | Fetches isolated profile, roadmap, schedule, checklists, courses, openings, requests, quiz history, and projects for one user. |
| `generate_domain_quiz` | `domain`, `language`, `topic`, `difficulty` | Generates a multiple-choice practice question with difficulty-weighted credits (`5`/`10`/`20`). |

---

## 8. Project Structure

```text
.
├── .dockerignore
├── .github/
│   └── workflows/
│       └── keep-alive.yml          # Scheduled /health ping to keep Render free tier warm
├── .gitignore
├── Dockerfile                      # Multi-stage Node 20 + Python 3.11 production image
├── README.md                       # Complete project report & documentation
├── render.yaml                     # Render Blueprint for single-service Docker deployment
├── backend/
│   ├── .env.example                # Required environment variable template
│   ├── requirements.txt            # FastAPI, Uvicorn, Supabase, MCP, httpx, pytest
│   ├── supabase_schema.sql         # Postgres + pgvector tables, index, and RPC function
│   ├── app/
│   │   ├── main.py                 # FastAPI entrypoint, CORS, /health, /mcp mount, SPA serving
│   │   ├── db.py                   # Supabase client initialization & in-memory fallbacks
│   │   ├── mcp_server.py           # MCPServer("PlacementPro") with 7 registered tools
│   │   ├── routers/
│   │   │   ├── ai.py               # /api/ai/* endpoints (roadmap, schedule, courses, jobs, quiz)
│   │   │   ├── auth.py             # /api/auth/*, /api/onboarding/*, /api/credits/*, /api/user/state
│   │   │   ├── dashboard.py        # /api/dashboard/beginner & /api/dashboard/veteran
│   │   │   └── rag.py              # /api/rag/query, /api/rag/ingest, /api/rag/profile
│   │   └── services/
│   │       ├── ai_generator.py     # OpenRouter JSON generation + local fallback generators
│   │       ├── rag.py              # Embedding generation, pgvector search & RAG orchestration
│   │       ├── user_context.py     # Strict per-user context extraction & prompt formatting
│   │       └── web_search.py       # DuckDuckGo HTML & Remotive live search integrations
│   └── tests/
│       └── test_api.py             # 6 end-to-end tests covering auth, AI, RAG, isolation & MCP
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts              # Local dev proxy (/api & /health -> localhost:8000)
    └── src/
        ├── App.tsx                 # Screen router (Auth -> Onboarding -> AppShell + Dashboard)
        ├── index.css
        ├── main.tsx
        ├── types.ts                # UserProfile & DomainCreditBreakdown interfaces
        ├── components/
        │   └── AppShell.tsx        # Track navigation sidebar, credit filter, floating RAG chat
        └── pages/
            ├── Auth.tsx            # Login & Sign Up views
            ├── Onboarding.tsx      # Beginner/Veteran role selection & 8-domain picker
            └── Dashboard.tsx       # Full interactive workspace for both tracks
```

---

## 9. Local Development Setup

### Prerequisites
- **Python 3.11+**
- **Node.js 20+** and **npm**
- A **Supabase** project (optional for local fallback testing, required for persistent DB & `pgvector`)
- **OpenRouter API Key(s)** (optional—local fallbacks work automatically without keys)

### Step 1: Configure Supabase Schema
1. Open your Supabase project's **SQL Editor**.
2. Execute the contents of [`backend/supabase_schema.sql`](backend/supabase_schema.sql). This enables `vector`, creates `profiles`, `rag_documents`, and `user_embeddings`, and installs `match_user_embeddings`.

### Step 2: Run the Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Fill in SUPABASE_URL, SUPABASE_KEY, OPENROUTER_API_KEY, OPENROUTER_API_KEY2
uvicorn app.main:app --reload --port 8000
```

### Step 3: Run the Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite automatically proxies `/api/*` and `/health` requests to `http://localhost:8000`.

---

## 10. Production Deployment (Render + Zero Cold Start)

This repository includes a **single-service multi-stage Docker Blueprint** ([`Dockerfile`](Dockerfile) + [`render.yaml`](render.yaml)) that compiles the React/Vite frontend and serves it directly from FastAPI on the same origin—eliminating CORS headaches and requiring only **one** free Web Service instance.

### Deploy on Render
1. Push this repository to GitHub (already configured).
2. In the **Render Dashboard**, select **New → Blueprint** and connect your repository.
3. Render detects [`render.yaml`](render.yaml) and prompts for your environment secrets:
   - `SUPABASE_URL`
   - `SUPABASE_KEY`
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_API_KEY2`
4. Deploy. Once live, verify `https://<your-service>.onrender.com/health`.

### Zero Cold Start on Render Free Tier
Render free Web Services spin down after 15 minutes of inactivity. To maintain **zero cold start** within Render's 750 free monthly instance hours:
- **Included GitHub Actions Keep-Alive ([`.github/workflows/keep-alive.yml`](.github/workflows/keep-alive.yml)):**
  - Go to GitHub **Settings → Secrets and variables → Actions → Variables** and add `RENDER_BACKEND_URL` = `https://<your-service>.onrender.com`.
  - The workflow pings `/health` every 12 minutes (`*/12 * * * *`).
- **Recommended External Monitor (for strict 5–10 min SLA):** Add a free HTTP monitor on **UptimeRobot** or **cron-job.org** targeting `https://<your-service>.onrender.com/health` every 10 minutes.

---

## 11. Testing & Verification

### Automated Backend Test Suite
Run from `backend/`:
```bash
python -m pytest -v --tb=short
```
**Verified Passing Suite (6/6 tests):**
- `test_health` — Verifies `/health` endpoint status, service name, Supabase flag, and `/mcp` mount.
- `test_auth_onboarding_and_all_domain_credits` — Tests signup, role/domain onboarding, cross-domain credit awarding, and `user_state` persistence across relogin.
- `test_ai_key2_endpoints_and_quiz_difficulty_credits` — Tests `/api/ai/quiz` (`easy`=5, `moderate`=10, `hard`=20), `/api/ai/roadmap`, `/api/ai/schedule`, `/api/ai/courses`, and `/api/ai/jobs`.
- `test_rag_query_and_per_user_embedding_isolation` — Verifies `/api/rag/profile` embedding generation and per-user `/api/rag/query` retrieval.
- `test_strict_user_a_vs_user_b_ai_and_mcp_isolation` — Proves User A's RAG queries and `get_user_career_context` MCP tool calls never leak User B's state or projects.
- `test_mcp_generate_domain_quiz_tool` — Confirms `generate_domain_quiz` is registered on `mcp.list_tools()` and returns valid credit-weighted quiz payloads.

### Frontend Production Build Check
Run from `frontend/`:
```bash
npm run build
```
Verified clean TypeScript compilation (`tsc`) and Vite production bundle (`dist/index.html` + CSS/JS chunks).

---

## 12. Security, Engineering Trade-offs & Future Roadmap

- **Current Security Trade-off (Hackathon Scope):** [`backend/supabase_schema.sql`](backend/supabase_schema.sql) disables Row Level Security (RLS) when using a backend `anon` key, and `auth.py` uses SHA-256 fallback hashing when Supabase Auth email confirmation is bypassed. Before scaling to multi-tenant production, switch `SUPABASE_KEY` to `service_role`, re-enable RLS, enforce JWT bearer validation on protected routes, and migrate password hashing to `bcrypt`/`argon2` via Supabase Auth.
- **Planned Enhancements:**
  - Real-time peer mentorship matching and live community feeds backed by dedicated Supabase tables.
  - Resume PDF parsing and automated skill-gap ingestion into `user_embeddings`.
  - GitHub OAuth & repository webhook integration to verify open-source contributions automatically before awarding collaboration credits.
