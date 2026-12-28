# VoltSpec — AI Transformer Engineering Workspace

VoltSpec is a transformer-engineering project that connects customer requirements, technical briefs, bill-of-materials (BOM) estimates and interactive 3D CAD models in one workspace. The goal is to turn a non-technical customer's description into an engineering request that qualified engineers can review and refine.

> **Development status:** active project / engineering prototype. AI outputs, BOM estimates and CAD artifacts require engineering review; this repository is not a production-security or engineering-safety certification.

## What the platform does

- **Customer workspace:** submit a project request, review project progress and documents, and discuss requirements with the AI assistant.
- **Engineer workbench:** review requests, technical briefs, requirements, BOM estimates and 3D CAD artifacts.
- **Multi-agent assistant:** a supervisor coordinates requirements analysis, knowledge retrieval, standards research, calculations and CAD-related workflows.
- **Knowledge retrieval:** a multilingual RAG pipeline for approved transformer-engineering reference documents.
- **3D visualization:** interactive transformer models and CAD downloads when the CAD integration is configured and generation succeeds.

## Architecture

| Layer | Technology / implementation | Location |
| --- | --- | --- |
| Frontend | React, Vite, React Router, Three.js, KaTeX | `ELSEWEDY-ELECTRIC/` |
| Backend | Python 3.12, FastAPI, Pydantic | `src/` |
| Database and sessions | SQLite, opaque random bearer session tokens stored as hashes | `db/`, `src/auth_deps.py` |
| Multi-agent orchestration | LangGraph, Groq/Gemini provider routing, conversation memory and guardrails | `src/agentic_system/multi_agent/` |
| Knowledge retrieval | ChromaDB and multilingual embeddings | `src/agentic_system/knowledge/Retrival/` |
| Tools and CAD | MCP, Zoo CAD integration, GLB/STEP/KCL artifacts | `src/agentic_system/mcp_server/`, `db/cad_models/` |

The UI and API are separate services. React communicates with FastAPI; the backend owns authentication, authorization, data access, and integrations with external AI and CAD services. Frontend route guards are for navigation and are not a substitute for API-side authorization.

## Local development

### Prerequisites

- Python 3.12.
- Node.js 22.x (22.13 or newer), or Node.js 24+, with npm. These versions meet the frontend lockfile's Vite and ESLint engine requirements.
- Git.

### 1. Get the code and configure local environment

```bash
git clone https://github.com/Veroxs0/ELSEWEDY-ELECTRIC-PROJECT.git
cd ELSEWEDY-ELECTRIC-PROJECT
```

Use the default branch for the team's baseline. To review the current security foundation changes, switch to the existing review branch:

```bash
git switch security/hardening
```

On first setup, copy `.env.example` to `.env` (`cp` on Linux/macOS, `Copy-Item` in PowerShell). Never commit your local `.env`, service credentials, private documents, or database files.

Configure only the providers needed for your workflow:

| Environment setting | Purpose |
| --- | --- |
| `GROQ_API_KEY` and/or `GEMINI_API_KEY` | LLM provider access |
| `TAVILY_API_KEY` | External standards research |
| `ZOO_API_KEY` | CAD generation integration |

See [the environment template](.env.example) for the available provider settings. Basic local authentication and focused regression tests do not require live provider credentials. AI/CAD features may be unavailable without valid credentials; keep them clearly distinguished from working features.

### 2. Run the backend

**Linux / macOS**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python db/init_db.py
python -m uvicorn src.main:app --host 127.0.0.1 --port 8000 --reload
```

**Windows PowerShell**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python db\init_db.py
python -m uvicorn src.main:app --host 127.0.0.1 --port 8000 --reload
```

- API: `http://127.0.0.1:8000`
- Local API documentation: `http://127.0.0.1:8000/docs`

### 3. Run the frontend

Open a second terminal from the repository root:

```bash
cd ELSEWEDY-ELECTRIC
npm ci
npm run dev
```

Open `http://localhost:5173`. If the API runs on another local address, set `VITE_API_BASE_URL` in a frontend-local environment configuration. The default API address is `http://127.0.0.1:8000`. Do not place provider secrets in Vite client-side variables.

### 4. Optional: rebuild the knowledge base

Place approved, non-sensitive engineering PDFs in `src/agentic_system/knowledge/books/` and run this from the repository root with the backend environment active:

```bash
python -m src.agentic_system.knowledge.Retrival.pipeline
```

This rebuilds the local retrieval collection. Treat retrieved documents and external tool results as untrusted content; review approved sources and derived engineering claims.

## Application routes

| Area | Routes |
| --- | --- |
| Public and account | `/home`, `/login`, `/signup`, `/user-signup`, `/forgot-password` |
| Customer workspace | `/user-dashboard`, `/user/projects`, `/user/projects/new`, `/user/projects/:projectId`, `/user/ai-assistant` |
| Engineer workspace | `/engineer/requests`, `/engineer/requests/:projectId`, `/engineer/settings` |

## Security foundation — review branch

The `security/hardening` branch is a **review candidate**, not an already released change to `main`. It adds centralized access policy, conversation scoping, session lifecycle controls, and bounded upload handling with regression tests.

On this branch:

- Ordinary registration remains available. Company self-service onboarding is temporarily paused until verified organization-scoped onboarding is designed.
- For a fresh local development database, a trusted operator can provision the first administrator interactively using the instructions in [Security Foundation](docs/security-foundation.md). No default administrator credentials are included.
- Historic unscoped AI conversations have not been migrated or deleted. The scoped conversation policy starts new isolated conversations.
- The current application upload read cap is 10 MiB. Complete document validation, ingress limits, tenant isolation and production deployment controls remain separate work.

The next milestone is organization membership and project-scoped authorization, with a simple onboarding experience and clear account/role semantics. Full application integration and team approval are required before merging or deploying.

## Tests and quality checks

From the project root, with backend dependencies installed:

```bash
python -m compileall -q src
python -m unittest discover -s tests -p 'test_security_foundation.py' -v
python -m unittest discover -s tests -p 'test_contact.py' -v
```

The security regression suite is present on the security review branch. The focused suite was validated using a disposable SQLite database: **22 security tests and 2 contact tests passed** in the review environment. This does not establish compatibility with every pinned dependency or validate the complete AI/CAD/RAG integration.

For frontend checks:

```bash
cd ELSEWEDY-ELECTRIC
npm run lint
npm test
npm run build
```

Run the full backend test suite and manual end-to-end checks after configuring dependencies. Do not treat unrun tests or unavailable external-provider workflows as successes.

## Repository structure

```text
ELSEWEDY-ELECTRIC-PROJECT/
├── ELSEWEDY-ELECTRIC/
│   ├── src/
│   │   ├── pages/                  # Public, customer and engineer screens
│   │   ├── components/            # Shared UI, dashboard and 3D views
│   │   └── services/              # API and authentication clients
│   ├── tests/
│   └── package-lock.json
├── src/
│   ├── main.py                    # FastAPI application
│   ├── database.py                # SQLite connection and schema initialization
│   ├── auth_deps.py               # Server-side session and role controls
│   ├── routes/                    # Authentication and workspace APIs
│   └── agentic_system/            # AI, tools, memory and knowledge retrieval
├── db/
│   ├── schema.sql
│   ├── init_db.py
│   └── cad_models/
├── tests/
├── docs/                          # Security review notes (review branch)
├── .env.example
└── requirements.txt
```

## Contributing

Coordinate changes through focused branches and pull requests. Preserve the current customer and engineer workflows, add regression coverage for behavior changes, and document any database migration or environment requirement. Do not merge unfinished changes, disclose private engineering data, or silently replace real integrations with mock results.

For security work on the review branch, see [the existing draft pull request](https://github.com/Veroxs0/ELSEWEDY-ELECTRIC-PROJECT/pull/1) and [Security Foundation](docs/security-foundation.md).
