from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.models.progress import ProgressRecord
from app.models.resume import Resume, ResumeAnalysis
from app.models.user import User
from app.schemas.resume import (
    ResumeAnalysisResponse,
    ResumeReanalyzeRequest,
    ResumeResponse,
)
from app.services.ai_service import analyze_resume_with_ai
from app.services.badge_service import evaluate_user_badges
from app.services.pdf_service import validate_and_extract_pdf
from app.services.storage_service import store_resume_file

router = APIRouter(prefix="/resume", tags=["Resume Analyzer"])


def _to_resume_response(resume: Resume) -> ResumeResponse:
    latest = (
        sorted(resume.analyses, key=lambda a: a.created_at, reverse=True)[0]
        if resume.analyses
        else None
    )
    return ResumeResponse(
        id=resume.id,
        filename=resume.filename,
        file_url=resume.file_url,
        target_role=resume.target_role,
        created_at=resume.created_at,
        latest_analysis=latest,
    )


@router.post("/upload", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_and_analyze_resume(
    file: UploadFile = File(...),
    target_role: str = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload a PDF resume, extract text, store file securely, and run AI analysis."""
    settings = get_settings()
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files are supported.",
        )

    file_bytes = await file.read()
    extracted_text = validate_and_extract_pdf(file_bytes, settings.MAX_RESUME_SIZE_BYTES)
    file_url = await store_resume_file(file_bytes, current_user.id, file.filename)

    resume = Resume(
        user_id=current_user.id,
        filename=file.filename,
        file_url=file_url,
        extracted_text=extracted_text,
        target_role=target_role,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    # Run AI analysis (if AI fails, resume remains persisted for retry)
    structured = analyze_resume_with_ai(extracted_text, target_role)
    analysis = ResumeAnalysis(
        resume_id=resume.id,
        user_id=current_user.id,
        overall_score=structured.overall_score,
        section_scores=structured.section_scores.model_dump(),
        feedback_json=structured.feedback.model_dump(),
        rewritten_bullets_json=[b.model_dump() for b in structured.rewritten_bullets],
    )
    db.add(analysis)
    db.add(
        ProgressRecord(
            user_id=current_user.id,
            metric="resume_score",
            value=float(structured.overall_score),
        )
    )
    db.commit()
    db.refresh(resume)

    evaluate_user_badges(db, current_user.id)
    return _to_resume_response(resume)


@router.post("/{resume_id}/reanalyze", response_model=ResumeAnalysisResponse)
def reanalyze_resume(
    resume_id: str,
    payload: ResumeReanalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Re-analyze an existing resume (creating a new versioned ResumeAnalysis)."""
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    role = payload.target_role or resume.target_role
    if payload.target_role:
        resume.target_role = payload.target_role

    structured = analyze_resume_with_ai(resume.extracted_text, role)
    analysis = ResumeAnalysis(
        resume_id=resume.id,
        user_id=current_user.id,
        overall_score=structured.overall_score,
        section_scores=structured.section_scores.model_dump(),
        feedback_json=structured.feedback.model_dump(),
        rewritten_bullets_json=[b.model_dump() for b in structured.rewritten_bullets],
    )
    db.add(analysis)
    db.add(
        ProgressRecord(
            user_id=current_user.id,
            metric="resume_score",
            value=float(structured.overall_score),
        )
    )
    db.commit()
    db.refresh(analysis)

    evaluate_user_badges(db, current_user.id)
    return analysis


@router.get("/history", response_model=List[ResumeResponse])
def get_resume_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all uploaded resumes and their latest analysis for the authenticated user."""
    resumes = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .all()
    )
    return [_to_resume_response(r) for r in resumes]


@router.get("/{resume_id}/analyses", response_model=List[ResumeAnalysisResponse])
def get_resume_analyses(
    resume_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve all analysis versions for a specific resume."""
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
    return sorted(resume.analyses, key=lambda a: a.created_at, reverse=True)
