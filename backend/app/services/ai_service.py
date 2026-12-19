import json
import logging
import re
from typing import List

from fastapi import HTTPException, status
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.core.config import get_settings
from app.schemas.interview import AnswerFeedback, InterviewSummary
from app.schemas.resume import StructuredResumeAnalysis

logger = logging.getLogger(__name__)


class AIServiceError(HTTPException):
    def __init__(self, detail: str, status_code: int = status.HTTP_503_SERVICE_UNAVAILABLE):
        super().__init__(status_code=status_code, detail=detail)


def _get_gemini_client() -> genai.Client:
    settings = get_settings()
    key = (settings.GEMINI_API_KEY or "").strip()
    if not key or key.startswith("your-"):
        raise AIServiceError(
            "Google Gemini API key is not configured on the backend. "
            "Set GEMINI_API_KEY in your environment to enable AI analysis."
        )
    return genai.Client(api_key=key, http_options={"timeout": 45000})


def _extract_json(text: str) -> dict:
    """Extract JSON object from Gemini response, handling markdown fences."""
    cleaned = text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1)
    else:
        brace_start = cleaned.find("{")
        brace_end = cleaned.rfind("}")
        if brace_start != -1 and brace_end != -1:
            cleaned = cleaned[brace_start : brace_end + 1]
    return json.loads(cleaned)


def _handle_gemini_error(exc: Exception, context_msg: str) -> AIServiceError:
    if isinstance(exc, APIError):
        code = getattr(exc, "code", None)
        msg_lower = str(exc).lower()
        logger.error("Gemini API error (%s) during %s", code, context_msg)
        if code == 429 or "resource_exhausted" in msg_lower or "quota" in msg_lower:
            return AIServiceError(
                "AI rate limit reached. Your work is saved—please retry in a moment.",
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        if code in (401, 403) or "api_key" in msg_lower or "permission" in msg_lower:
            return AIServiceError(
                "Google Gemini API key is invalid or lacks permission. Please check GEMINI_API_KEY.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        if code == 404 or "not found" in msg_lower:
            return AIServiceError(
                "Configured Gemini model is unavailable. Please check GEMINI_MODEL.",
                status_code=status.HTTP_502_BAD_GATEWAY,
            )
        return AIServiceError(
            f"AI service error during {context_msg}. Your data is saved—please retry.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    if isinstance(exc, TimeoutError):
        return AIServiceError(
            f"AI {context_msg} timed out. Your data is saved—please retry.",
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
        )

    logger.error("Unexpected AI error during %s (%s)", context_msg, type(exc).__name__)
    return AIServiceError(
        f"AI returned an unexpected format during {context_msg}. Please retry.",
        status_code=status.HTTP_502_BAD_GATEWAY,
    )


def analyze_resume_with_ai(extracted_text: str, target_role: str) -> StructuredResumeAnalysis:
    """Analyze resume text against a target role using Google Gemini and validate output."""
    client = _get_gemini_client()
    settings = get_settings()

    system_prompt = (
        "You are an expert technical recruiter and placement coach for Indian engineering "
        "and MCA students. Analyze the provided resume strictly based on its actual content. "
        "NEVER invent projects, experience, certifications, metrics, or achievements that are "
        "not present in the resume. Return ONLY valid JSON matching the exact schema."
    )

    user_prompt = f"""Analyze this resume for the target role: "{target_role}".

Resume text:
\"\"\"
{extracted_text[:12000]}
\"\"\"

Return ONLY a JSON object with this exact structure:
{{
  "overall_score": <integer 0-100>,
  "section_scores": {{
    "summary": <integer 0-100>,
    "skills": <integer 0-100>,
    "projects": <integer 0-100>,
    "education": <integer 0-100>,
    "formatting": <integer 0-100>
  }},
  "feedback": {{
    "strengths": [<string>, ...],
    "weaknesses": [<string>, ...],
    "missing_skills": [<string>, ...],
    "improvement_suggestions": [<string>, ...],
    "role_alignment": "<concise paragraph>"
  }},
  "rewritten_bullets": [
    {{
      "original": "<exact bullet from resume>",
      "improved": "<stronger action-oriented version without inventing facts>",
      "explanation": "<why this improves ATS & recruiter impact>"
    }}
  ]
}}"""

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.2,
                max_output_tokens=1800,
                response_mime_type="application/json",
                response_schema=StructuredResumeAnalysis,
            ),
        )
        raw_text = (response.text or "").strip()
        if not raw_text:
            raise ValueError("Empty response from Gemini")
        parsed = _extract_json(raw_text)
        return StructuredResumeAnalysis.model_validate(parsed)
    except Exception as exc:
        raise _handle_gemini_error(exc, "resume analysis")


def generate_interview_question_ai(
    role: str,
    category: str,
    difficulty: str,
    previous_questions: List[str],
    question_number: int,
    total_questions: int,
) -> str:
    """Generate a single tailored interview question using Google Gemini."""
    client = _get_gemini_client()
    settings = get_settings()

    prev_block = "\n".join(f"- {q}" for q in previous_questions) if previous_questions else "None yet."

    system_prompt = (
        "You are an experienced technical/HR interviewer conducting a campus placement "
        "or internship mock interview. Ask clear, realistic, single-part questions."
    )

    user_prompt = f"""Generate question #{question_number} of {total_questions} for a {difficulty} difficulty {category} interview for the role: {role}.

Previously asked questions (do NOT repeat):
{prev_block}

Return ONLY the question text, with no numbering, quotes, or preamble."""

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.5,
                max_output_tokens=300,
            ),
        )
        question = (response.text or "").strip().strip('"')
        if not question:
            raise ValueError("Empty question returned")
        return question
    except Exception as exc:
        raise _handle_gemini_error(exc, "question generation")


def evaluate_interview_answer_ai(
    role: str,
    category: str,
    difficulty: str,
    question: str,
    answer: str,
) -> AnswerFeedback:
    """Evaluate a student's interview answer using consistent criteria."""
    client = _get_gemini_client()
    settings = get_settings()

    system_prompt = (
        "You are a fair, constructive placement interviewer. Evaluate the candidate's answer "
        "using consistent criteria: technical/behavioral accuracy, clarity, structure (e.g. STAR "
        "for HR, trade-offs/complexity for Technical), and completeness. Return ONLY valid JSON."
    )

    user_prompt = f"""Role: {role}
Category: {category}
Difficulty: {difficulty}
Question: {question}
Candidate Answer: {answer[:6000]}

Return ONLY a JSON object with this exact schema:
{{
  "score": <number 0.0 to 10.0>,
  "good_points": [<string>, ...],
  "missing_concepts": [<string>, ...],
  "improvements": [<string>, ...],
  "sample_strong_answer": "<concise model answer>"
}}"""

    try:
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.2,
                max_output_tokens=900,
                response_mime_type="application/json",
                response_schema=AnswerFeedback,
            ),
        )
        raw_text = (response.text or "").strip()
        if not raw_text:
            raise ValueError("Empty evaluation response from Gemini")
        parsed = _extract_json(raw_text)
        return AnswerFeedback.model_validate(parsed)
    except Exception as exc:
        raise _handle_gemini_error(exc, "answer evaluation")


def generate_interview_summary_ai(
    role: str,
    category: str,
    qa_items: List[dict],
) -> InterviewSummary:
    """Synthesize overall interview strengths, weak topics, and recommendations."""
    scores = [item["score"] for item in qa_items if item.get("score") is not None]
    answered_count = sum(1 for item in qa_items if not item.get("skipped") and item.get("answer"))
    skipped_count = sum(1 for item in qa_items if item.get("skipped"))
    total_score = round(sum(scores), 2) if scores else 0.0
    avg_score = round(total_score / len(scores), 2) if scores else 0.0

    try:
        client = _get_gemini_client()
        settings = get_settings()
        summary_input = json.dumps(qa_items, default=str)[:8000]
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=f"""Role: {role}, Category: {category}
Q&A Data: {summary_input}

Return ONLY JSON:
{{
  "strengths": [<string>, ...],
  "weak_topics": [<string>, ...],
  "recommendations": [<string>, ...]
}}""",
            config=types.GenerateContentConfig(
                system_instruction=(
                    "Summarize this mock interview objectively based only on the provided Q&A data. "
                    "Return ONLY JSON."
                ),
                temperature=0.2,
                max_output_tokens=700,
                response_mime_type="application/json",
            ),
        )
        parsed = _extract_json((response.text or "").strip())
        return InterviewSummary(
            total_score=total_score,
            average_score=avg_score,
            answered_count=answered_count,
            skipped_count=skipped_count,
            strengths=parsed.get("strengths", []),
            weak_topics=parsed.get("weak_topics", []),
            recommendations=parsed.get("recommendations", []),
        )
    except Exception as exc:
        logger.warning("Falling back to deterministic interview summary: %s", exc)
        strengths: List[str] = []
        weak_topics: List[str] = []
        for item in qa_items:
            fb = item.get("feedback") or {}
            strengths.extend(fb.get("good_points", [])[:1])
            weak_topics.extend(fb.get("missing_concepts", [])[:1])
        return InterviewSummary(
            total_score=total_score,
            average_score=avg_score,
            answered_count=answered_count,
            skipped_count=skipped_count,
            strengths=list(dict.fromkeys(strengths))[:4],
            weak_topics=list(dict.fromkeys(weak_topics))[:4],
            recommendations=[
                "Review the missing concepts highlighted in your lowest-scoring answers.",
                f"Practice 3-5 targeted {category} questions for {role} in the Question Bank.",
            ],
        )
