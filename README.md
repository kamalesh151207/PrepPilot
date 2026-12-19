# PrepPilot

**Your AI co-pilot for placements and internships.**

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=ffffff)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=ffffff)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-3ECF8E?logo=supabase&logoColor=000000)](https://supabase.com/)
[![Firebase](https://img.shields.io/badge/Auth-Firebase-FFCA28?logo=firebase&logoColor=000000)](https://firebase.google.com/)
[![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-4285F4?logo=googlegemini&logoColor=ffffff)](https://ai.google.dev/)

---

## Introduction

**PrepPilot** is a full-stack, AI-powered career preparation platform built for B.Tech, MCA, and engineering students preparing for campus placements and internships. Upload a PDF resume, select a target role, and PrepPilot generates a structured skill-gap analysis, runs interactive AI mock interviews with evaluation, and builds a personalized weekly preparation plan backed by persistent progress tracking.

---

## Main Features

- **Personalized Dashboard**: Displays real user progress, resume score overview, interview readiness, skill-gap summary, weekly task completion, and quick actions without fabricated metrics.
- **AI Resume Analyzer & History**: Upload PDF resumes (`PyMuPDF` + `pdfplumber` text extraction), receive structured Google Gemini feedback (overall score, section-wise scores, strengths, weaknesses, missing skills, role alignment, and rewritten bullet suggestions), re-analyze, and review historical analyses.
- **AI Mock Interviews & History**: Interactive role-based mock interviews (Technical, HR, Behavioral, System Design) with AI-generated questions, answer evaluation, skip support, voice input fallback via browser Web Speech API, and full session history.
- **Skill Gap Finder**: Assesses current skills against target engineering roles and adds missing skills directly into the weekly preparation plan.
- **Weekly Preparation Plan**: Generates structured weekly preparation tasks and lets users track completion status.
- **Question Bank & Practice**: Curated practice questions with attempt tracking and progress metrics.
- **User Profile & Multi-Step Onboarding**: Collects personal, academic, and career preferences (college, degree, department, graduation year, skills, target roles, target companies) and personalizes the application across the sidebar, dashboard, and AI workflows.
- **Profile Photo Upload & Cropper**: Circular avatar support with JPG/JPEG/PNG/WebP upload, interactive pan/zoom cropper (`400x400` WebP optimization via Pillow), live preview, immediate app-wide sync, and automatic cleanup on replacement or removal.
- **Settings & Account Lifecycle**: Manage profile details, view authenticated account metadata, switch themes, and permanently delete accounts across both Firebase Authentication and the backend database.
- **Placement Cell Admin Overview**: Role-based admin overview endpoint (`ADMIN_EMAILS`) with cohort score charts.
- **Responsive UI & Light/Dark Themes**: Persistent `light`, `dark`, and `system` theme switching via `next-themes`, reduced-motion support, and responsive desktop/tablet/mobile layouts.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3.4 |
| **UI, Charts & Animation** | Lucide React, Framer Motion, Recharts, Lottie React, `canvas-confetti`, `react-countup`, `next-themes` |
| **Backend** | Python, FastAPI, Pydantic v2, Uvicorn, SlowAPI (rate limiting), Pillow |
| **Authentication** | Firebase Authentication (Email/Password & Google Sign-In), Firebase Admin SDK |
| **Database & Migrations** | PostgreSQL (Supabase), SQLAlchemy 2, Alembic, `psycopg` (with SQLite fallback for local tests) |
| **Storage** | Supabase Storage (`resumes` & `profile-images` buckets) with local filesystem fallback |
| **AI Integration** | Google Gemini API (`google-genai` SDK) |
| **Testing & Tooling** | Pytest, HTTPX, Vitest, React Testing Library, `tsc`, GitHub Actions |
| **Deployment** | Vercel (Frontend), Render / Railway (Backend) |

---

## Application Architecture

```mermaid
flowchart LR
    U["Student Browser (Next.js 15 + React 19)"] -->|"Sign In / ID Token"| FB["Firebase Authentication"]
    U -->|"REST API + Bearer ID Token"| API["FastAPI Backend (/api/v1)"]
    API -->|"Verify Token / Delete User"| FBA["Firebase Admin SDK"]
    API -->|"SQLAlchemy + psycopg"| DB["Supabase PostgreSQL"]
    API -->|"Resume PDFs & Profile Avatars"| ST["Supabase Storage / Local Fallback"]
    API -->|"Resume, Interview & Plan Prompts"| AI["Google Gemini API (google-genai)"]
```

1. **Frontend (`frontend/`)** authenticates users via the Firebase Web SDK and attaches the Firebase ID token as a `Bearer` token on every API request to FastAPI.
2. **Backend (`backend/`)** verifies tokens via Firebase Admin SDK (`backend/app/core/security.py`), enforces user-scoped access and deleted-account checks, parses PDFs, calls Google Gemini (`backend/app/services/ai_service.py`), and persists data in Supabase PostgreSQL.
3. **Storage (`backend/app/services/storage_service.py`)** optimizes profile avatars to `400x400` WebP and stores uploaded resumes/avatars in Supabase Storage when configured (falling back to `backend/uploads/` in local development).

---

## Project Folder Structure

```text
PrepPilot/
├── .github/workflows/ci.yml       # CI pipeline (backend pytest + frontend tests/build)
├── .env.example                   # Safe environment variable template
├── .gitignore                     # Excludes secrets, builds, venvs, uploads, and local DBs
├── docs/                          # Setup guides (Firebase, Supabase, AI, Deployment)
├── backend/
│   ├── alembic/                   # Database migrations
│   ├── app/
│   │   ├── api/v1/                # FastAPI route handlers (auth, onboarding, resume, interview, etc.)
│   │   ├── core/                  # Config, database engine, logging, Firebase security
│   │   ├── models/                # SQLAlchemy ORM models
│   │   ├── schemas/               # Pydantic request/response schemas
│   │   └── services/              # Gemini AI, PDF extraction, storage, skill/plan/badge services
│   ├── tests/                     # Pytest API & lifecycle test suite
│   └── requirements.txt           # Python dependencies
└── frontend/
    ├── src/
    │   ├── app/                   # Next.js App Router pages (landing, auth, onboarding, dashboard/*)
    │   ├── components/            # UI primitives, charts, landing sections, dashboard shell
    │   ├── context/               # AuthContext (Firebase session + backend profile sync)
    │   ├── lib/                   # API client, Firebase initialization, utilities
    │   ├── test/                  # Vitest + React Testing Library specs
    │   └── types/                 # Shared TypeScript interfaces
    ├── package.json               # Frontend dependencies and scripts
    └── tsconfig.json              # TypeScript configuration
```

---

## Installation and Setup

### Prerequisites

- **Node.js** 20+ and `npm`
- **Python** 3.11+
- A **Firebase** project (Email/Password and Google providers enabled)
- A **Supabase** project (PostgreSQL connection string; optional Storage buckets)
- A **Google Gemini** API key

### 1. Clone the Repository

```bash
git clone https://github.com/kamalesh151207/PrepPilot.git
cd PrepPilot
```

### 2. Configure Environment Variables

Copy `.env.example` into root `.env` (for the backend) and `frontend/.env.local` (for the frontend), then populate your own credentials. Never commit `.env` or `.env.local`.

For service-specific instructions, see:
- [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md)
- [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)
- [docs/AI_SETUP.md](docs/AI_SETUP.md)
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

### 3. Start the Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/v1/health`
- Interactive OpenAPI docs: `http://127.0.0.1:8000/api/v1/docs`

### 4. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

- Application URL: `http://localhost:3000`

---

## Environment Variables

See [`.env.example`](.env.example) for the complete template.

### Backend (`.env`)

| Variable | Description |
|---|---|
| `ENVIRONMENT` | `development` or `production` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `DATABASE_URL` | PostgreSQL / Supabase connection URI |
| `GEMINI_API_KEY` | Google Gemini API key (backend-only) |
| `GEMINI_MODEL` | Gemini model identifier (e.g., `gemini-3.5-flash-lite`) |
| `FIREBASE_PROJECT_ID` | Firebase project ID matching the frontend |
| `FIREBASE_CREDENTIALS_PATH` / `FIREBASE_CREDENTIALS_JSON` | Optional Firebase Admin service account credentials |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Optional Supabase Storage credentials |
| `SUPABASE_STORAGE_BUCKET` | Resume storage bucket name (`resumes`) |
| `SUPABASE_PROFILE_BUCKET` | Profile avatar bucket name (`profile-images`) |
| `ADMIN_EMAILS` | Comma-separated admin emails for `/dashboard/admin` |
| `SENTRY_DSN` | Optional Sentry DSN |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL (`http://127.0.0.1:8000/api/v1`) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase Web SDK API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase Web App ID |

---

## Authentication and Database

- **Firebase Authentication**: Supports Email/Password registration, login, password reset, and Google Sign-In (`signInWithPopup`).
- **Backend Token Verification**: FastAPI verifies Firebase ID tokens on protected routes and derives the user's identity strictly from the verified `uid`.
- **Deleted Account Lifecycle**: Deleting an account removes the Firebase user, deletes/cleans up associated database records and uploaded files, records the deleted `firebase_uid` to block stale tokens, and allows clean same-email re-registration under a newly generated `firebase_uid`.
- **Supabase PostgreSQL**: Stores user profiles, academic/career metadata, resumes, AI analyses, mock interviews, skill gaps, weekly plans, question attempts, and progress records.

---

## AI Integration

PrepPilot uses the official `google-genai` SDK on the backend (`backend/app/services/ai_service.py`) with structured JSON prompts and timeout/error handling (distinguishing `401`/`403`, `404`, `429`, and `503` responses) for:
- Resume parsing evaluation and improvement suggestions
- Role-specific mock interview question generation and answer feedback
- Skill-gap assessment and weekly preparation plan generation

All AI requests run exclusively on the backend; `GEMINI_API_KEY` is never exposed to the client.

---

## UI/UX

- Cohesive design system using `Inter`, `Plus Jakarta Sans`, and `JetBrains Mono`
- Consistent `DashboardShell` sidebar and topbar with live user identity and avatar
- Full `light`, `dark`, and `system` theme support across all routes, charts, modals, and inputs
- Subtle Framer Motion transitions respecting `prefers-reduced-motion`
- Explicit loading skeletons and honest empty states for new accounts

---

## Security

- Backend APIs derive user identity strictly from verified Firebase ID tokens (never trusting client-supplied UIDs).
- `GEMINI_API_KEY`, database credentials, and service-role keys remain strictly on the backend and are excluded via `.gitignore`.
- Rate limiting is applied via `slowapi`.
- Note: Supabase database access is mediated through the FastAPI backend using SQLAlchemy; if direct client-side Supabase queries are added in the future, enable and test Supabase Row Level Security (RLS) policies on all user tables.

---

## Testing

### Backend (Pytest)

```bash
cd backend
.venv/bin/pytest -v
```

Verified result: `9 passed` (health check, auth/onboarding, PDF validation, resume analysis, mock interviews, skill gaps/weekly plan/admin RBAC, account deletion safety, and profile photo upload/replace/remove).

### Frontend (Vitest, TypeScript, and Production Build)

```bash
cd frontend
npm test
npx tsc --noEmit
npm run build
```

Verified results:
- `npm test`: `1` test file, `5` tests passed (`ScoreRing`, `Hero`, `ProductPreview`, `ThemeToggle`, `Settings`)
- `npx tsc --noEmit`: `0` errors
- `npm run build`: `14/14` static routes compiled and prerendered cleanly

---

## Future Improvements

- Automated Playwright end-to-end browser test suite in CI
- Real-time collaborative peer mock interviews
- Direct Supabase Storage signed URL support for private resume downloads
- Expanded ESLint configuration (`next lint` non-interactive setup)

---

## Contributing

1. Fork the repository and create a feature branch from `main`.
2. Keep secrets out of commits (`.env` and `.env.local` are gitignored).
3. Run `pytest -v`, `npm test`, `npx tsc --noEmit`, and `npm run build` before opening a pull request.

---

## License

This repository currently has no declared license. All rights remain with the author unless a license file is added.

---

## Author

**Kamalesh V**  
GitHub: [https://github.com/kamalesh151207](https://github.com/kamalesh151207)
