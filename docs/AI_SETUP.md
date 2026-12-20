# Google Gemini AI Setup Guide

1. Create an API key in [Google AI Studio](https://aistudio.google.com/).
2. Set `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite` in root `.env`.
3. Never expose `GEMINI_API_KEY` in `frontend/.env.local` or any `NEXT_PUBLIC_*` variable.
4. All AI calls (resume analysis, interview question generation, answer evaluation, summary generation) run strictly on the FastAPI backend via `google-genai` with Pydantic schema validation and graceful error handling.
