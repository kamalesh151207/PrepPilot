# Anthropic Claude AI Setup Guide

1. Create an API key in the [Anthropic Console](https://console.anthropic.com/).
2. Set `ANTHROPIC_API_KEY` and `CLAUDE_MODEL=claude-sonnet-4-20250514` in `backend/.env`.
3. Never expose `ANTHROPIC_API_KEY` in `frontend/.env.local` or any `NEXT_PUBLIC_*` variable.
4. All AI calls (resume analysis, interview question generation, answer evaluation, summary generation) run strictly on the FastAPI backend with Pydantic schema validation and graceful error handling.
