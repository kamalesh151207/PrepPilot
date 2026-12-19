# Supabase PostgreSQL & Storage Setup Guide

1. Create a project at [Supabase](https://supabase.com/).
2. **PostgreSQL Database**:
   - Go to **Project Settings -> Database -> Connection String (URI)**.
   - Replace `postgresql://` with `postgresql+psycopg://` and set `DATABASE_URL` in `backend/.env`.
   - Run Alembic migrations:
     ```bash
     cd backend
     .venv/bin/alembic upgrade head
     ```
3. **Supabase Storage (Optional)**:
   - Create a private bucket named `resumes` in **Storage**.
   - Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET=resumes` in `backend/.env`.
   - If left blank, PrepPilot stores uploaded PDFs locally under `backend/uploads/`.
