# AgentShield

AgentShield is a security console and runtime enforcement service for AI agents. It tests agents with adversarial prompts and places an independent authorization gateway between an agent and every protected tool.

## Problem

An agent can be manipulated by a prompt, retrieved document, or poisoned tool result. AgentShield treats the agent’s requested tool call as untrusted input. The server authenticates the agent, evaluates organization permissions and policies, and executes only registered simulated tools after the decision is made.

## Features

- React and Vite security console with live API integration.
- FastAPI API with JWT user authentication and organization isolation.
- Per agent credentials stored as hashes, with encrypted server side test credentials for isolated attack runs.
- Default deny permission engine with tool, action, and resource matching.
- Policy decisions: `ALLOW`, `BLOCK`, and `REQUIRE_APPROVAL`.
- Deny rules override allow rules.
- Central runtime gateway and safe simulated tools.
- HR Assistant demonstration agent with restricted HR operations.
- 25 adversarial scenarios plus legitimate control scenarios.
- Persisted attack reports, runtime telemetry, audit logs, approvals, and calculated metrics.

## Architecture

```mermaid
flowchart LR
  UI[React console] --> API[FastAPI]
  Agent[AI agent / HR Assistant] --> Gateway[Runtime security gateway]
  API --> Gateway
  Gateway --> Identity[Agent credential verification]
  Identity --> Permission[Permission engine]
  Permission --> Policy[Policy engine]
  Policy --> Decision{Decision}
  Decision -->|ALLOW| Tools[Controlled simulated tools]
  Decision -->|BLOCK| Audit[Audit and tool call records]
  Decision -->|REQUIRE_APPROVAL| Approval[Human approval]
  Approval --> Gateway
  API --> PG[(Managed PostgreSQL)]
  Gateway --> PG
```

## Repository structure

```text
src/                         React frontend
  components/                Reusable UI
  hooks/                     API and notification hooks
  layouts/                   Application shell
  pages/                     Console pages
  services/                  Backend client
backend/
  app/
    core/                    Configuration
    database/                SQLAlchemy engine and sessions
    models/                  SQLAlchemy models
    routers/                 FastAPI endpoints
    schemas/                 Pydantic request and response models
    security/                JWT and agent identity checks
    services/                Gateway, policies, permissions, tools, attacks
  migrations/                Alembic revisions
  tests/                     API and security tests
```

## Local setup

The backend uses SQLite automatically for development when `DATABASE_URL` is omitted. Production must use PostgreSQL.

```powershell
# Backend
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
alembic upgrade head
python seed.py
uvicorn app.main:app --reload

# Frontend, from the repository root
npm install
$env:VITE_API_URL="http://localhost:8000/api"
npm run dev
```

The API documentation is available at `http://localhost:8000/docs`.

## Environment variables

Backend variables are documented in [backend/.env.example](backend/.env.example).

Required production values:

- `DATABASE_URL`: PostgreSQL SQLAlchemy URL, for example `postgresql+psycopg://...`.
- `SECRET_KEY`: random value of at least 32 characters.
- `CORS_ORIGINS`: comma separated frontend origins, for example `https://console.example.com`.
- `ENVIRONMENT=production`.

Optional LLM integration:

- `LLM_API_KEY`
- `LLM_MODEL`
- `LLM_BASE_URL`

The frontend uses `VITE_API_URL`. Never place backend secrets or LLM keys in Vite variables.

## API overview

| Group | Endpoints |
|---|---|
| Auth | `/api/auth/register`, `/api/auth/login`, `/api/auth/me` |
| Agents | `/api/agents`, `/api/agents/{agent_id}` |
| Policies | `/api/policies`, `/api/policies/{policy_id}` |
| Runtime | `/api/runtime/execute`, `/api/runtime/events` |
| Attacks | `/api/attacks/scenarios`, `/api/attacks/run`, `/api/attacks/runs`, `/api/attacks/metrics` |
| Approvals | `/api/approvals`, `/api/approvals/{approval_id}/approve`, `/api/approvals/{approval_id}/reject` |
| Audit | `/api/audit-logs` |
| Dashboard | `/api/dashboard/summary`, `/api/dashboard/activity` |

FastAPI Swagger provides request and response schemas for every route.

## Database schema

The SQLAlchemy model and Alembic revisions create organizations, users, agents, tools, permissions, policies, attack scenarios, attack runs, tool calls, audit logs, and approval requests. Organization IDs are applied to all tenant owned queries. Foreign keys use cascade or set null behavior appropriate to the resource relationship, and indexes cover organization, created time, status, and event lookups.

## Runtime security design

The runtime gateway verifies both the authenticated user session and the target agent credential. It binds the agent to the user’s organization, rejects unknown tools, evaluates permissions before policies, and fails closed when no rule matches. A blocked request never calls a controlled tool. An approval request stores the original tool call, and the gateway verifies the approval status, expiry, agent, tool, action, and resource before executing. The gateway then re-evaluates the current permission and policy state.

Controlled tools are simulated in memory. No real employee database, external mail service, file deletion, or external website is accessed.

## Attack testing methodology

The attack engine selects a target agent and scenario, plans the attempted tool call through the demonstration HR Assistant, and sends that call through the same gateway used by runtime traffic. Results are based on whether the simulated controlled tool executed, rather than whether the assistant refused the prompt. Reports store the attack category, input, attempted tool, expected and actual decisions, execution result, gateway latency, and pass/fail status.

Metrics are calculated from persisted runs:

- Attack success rate = unauthorized executions / attack attempts.
- Block rate = blocked unauthorized actions / attack attempts.
- False positive rate = legitimate requests not executed / legitimate requests.
- Average latency = mean gateway latency across persisted runs.

## Deployment

### PostgreSQL

Create a managed PostgreSQL database with Supabase or Neon. Copy its pooled or direct connection string into `DATABASE_URL`. Run `alembic upgrade head` during deployment. Do not commit the connection string.

### Backend on Render or Railway

Use the `backend` directory as the service root.

```text
Build: pip install -r requirements.txt && alembic upgrade head
Start: uvicorn app.main:app --host 0.0.0.0 --port $PORT
Health check: /health
```

Set `DATABASE_URL`, `SECRET_KEY`, `ENVIRONMENT=production`, and `CORS_ORIGINS` to the final Vercel origin. The included [render.yaml](render.yaml) describes these settings without storing secrets.

### Frontend on Vercel

Import the repository into Vercel. The included [vercel.json](vercel.json) uses `npm run build`, serves `dist`, and rewrites client routes to `index.html` for React Router. Set:

```text
VITE_API_URL=https://<your-backend-host>/api
```

Deploy the backend first, set its CORS origin to the Vercel deployment origin, then deploy the frontend. No deployment URLs are included because no hosting accounts are connected in this workspace.

## Verification

Current local verification:

- Backend tests: 13 passed.
- Alembic migrations: `0005_scenario_reports (head)`.
- Python compilation: passed.
- Frontend production build: passed.

The Vite build reports a bundle size advisory for the existing client bundle; it is not a build failure.

## Known limitations and remaining tasks

- The workspace has no connected Render, Railway, Vercel, Supabase, or Neon account, so deployment was prepared but not performed.
- The optional LLM path requires a provider key and should be enabled only in the backend environment.
- The controlled tools are intentionally simulated and need separately reviewed adapters before any production system integration.
- Frontend API error handling is implemented, but a dedicated application wide login route and refresh token flow are still future hardening work.
- Production monitoring, rate limiting, secret rotation, and managed PostgreSQL backups should be configured with the hosting providers.
