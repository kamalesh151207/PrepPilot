# Deployment Guide

## Frontend (Vercel)
1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Add all `NEXT_PUBLIC_*` variables from `.env.example` in Vercel Project Settings.
3. Set `NEXT_PUBLIC_API_URL` to your deployed FastAPI URL (e.g. `https://api.preppilot.app/api/v1`).

## Backend (Render / Railway)
1. Create a Web Service pointing to `backend/`.
2. Build command: `pip install -r requirements.txt`
3. Start command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Set environment variables: `DATABASE_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `FIREBASE_PROJECT_ID`, `FIREBASE_CREDENTIALS_JSON`, `CORS_ORIGINS`, `ADMIN_EMAILS`, and optional `SENTRY_DSN`.
