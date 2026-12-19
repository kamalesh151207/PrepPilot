from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.interview import InterviewAnswer, InterviewSession
from app.models.progress import ProgressRecord
from app.models.user import User
from app.schemas.interview import (
    InterviewSessionResponse,
    SkipQuestionRequest,
    StartInterviewRequest,
    SubmitAnswerRequest,
)
from app.services.ai_service import (
    evaluate_interview_answer_ai,
    generate_interview_question_ai,
    generate_interview_summary_ai,
)
from app.services.badge_service import evaluate_user_badges

router = APIRouter(prefix="/interview", tags=["Mock Interview"])


def _get_owned_session(db: Session, session_id: str, user_id: str) -> InterviewSession:
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id, InterviewSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview session not found.",
        )
    return session


@router.post("/start", response_model=InterviewSessionResponse, status_code=status.HTTP_201_CREATED)
def start_interview(
    payload: StartInterviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a new mock interview session and generate the first question."""
    first_question = generate_interview_question_ai(
        role=payload.role,
        category=payload.category,
        difficulty=payload.difficulty,
        previous_questions=[],
        question_number=1,
        total_questions=payload.question_count,
    )

    session = InterviewSession(
        user_id=current_user.id,
        role=payload.role,
        category=payload.category,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        status="in_progress",
    )
    db.add(session)
    db.flush()

    db.add(
        InterviewAnswer(
            session_id=session.id,
            question_index=0,
            question=first_question,
        )
    )
    db.commit()
    db.refresh(session)
    return session


@router.post("/{session_id}/answer", response_model=InterviewSessionResponse)
def submit_answer(
    session_id: str,
    payload: SubmitAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Save answer, evaluate it with AI, and generate the next question if applicable."""
    session = _get_owned_session(db, session_id, current_user.id)
    if session.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Interview session is already completed.",
        )

    ans_row = (
        db.query(InterviewAnswer)
        .filter(
            InterviewAnswer.session_id == session.id,
            InterviewAnswer.question_index == payload.question_index,
        )
        .first()
    )
    if not ans_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    # Preserve student answer before calling AI so retries never lose work
    ans_row.answer = payload.answer
    ans_row.skipped = False
    ans_row.wpm = payload.wpm
    ans_row.filler_words = payload.filler_words
    db.commit()

    feedback = evaluate_interview_answer_ai(
        role=session.role,
        category=session.category,
        difficulty=session.difficulty,
        question=ans_row.question,
        answer=payload.answer,
    )
    ans_row.score = feedback.score
    ans_row.feedback_json = feedback.model_dump()
    db.commit()

    # Generate next question if not already generated and more remain
    next_index = payload.question_index + 1
    if next_index < session.question_count:
        existing_next = (
            db.query(InterviewAnswer)
            .filter(
                InterviewAnswer.session_id == session.id,
                InterviewAnswer.question_index == next_index,
            )
            .first()
        )
        if not existing_next:
            prev_questions = [a.question for a in session.answers]
            next_q = generate_interview_question_ai(
                role=session.role,
                category=session.category,
                difficulty=session.difficulty,
                previous_questions=prev_questions,
                question_number=next_index + 1,
                total_questions=session.question_count,
            )
            db.add(
                InterviewAnswer(
                    session_id=session.id,
                    question_index=next_index,
                    question=next_q,
                )
            )
            db.commit()

    db.refresh(session)
    return session


@router.post("/{session_id}/skip", response_model=InterviewSessionResponse)
def skip_question(
    session_id: str,
    payload: SkipQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a question as skipped and generate the next question if applicable."""
    session = _get_owned_session(db, session_id, current_user.id)
    ans_row = (
        db.query(InterviewAnswer)
        .filter(
            InterviewAnswer.session_id == session.id,
            InterviewAnswer.question_index == payload.question_index,
        )
        .first()
    )
    if not ans_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    ans_row.skipped = True
    db.commit()

    next_index = payload.question_index + 1
    if next_index < session.question_count:
        existing_next = (
            db.query(InterviewAnswer)
            .filter(
                InterviewAnswer.session_id == session.id,
                InterviewAnswer.question_index == next_index,
            )
            .first()
        )
        if not existing_next:
            prev_questions = [a.question for a in session.answers]
            next_q = generate_interview_question_ai(
                role=session.role,
                category=session.category,
                difficulty=session.difficulty,
                previous_questions=prev_questions,
                question_number=next_index + 1,
                total_questions=session.question_count,
            )
            db.add(
                InterviewAnswer(
                    session_id=session.id,
                    question_index=next_index,
                    question=next_q,
                )
            )
            db.commit()

    db.refresh(session)
    return session


@router.post("/{session_id}/complete", response_model=InterviewSessionResponse)
def complete_interview(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Complete the interview session, compute summary, and persist progress."""
    session = _get_owned_session(db, session_id, current_user.id)
    if session.status == "completed" and session.summary_json:
        return session

    qa_items = [
        {
            "question": a.question,
            "answer": a.answer,
            "score": a.score,
            "skipped": a.skipped,
            "feedback": a.feedback_json,
        }
        for a in session.answers
    ]
    summary = generate_interview_summary_ai(session.role, session.category, qa_items)

    session.status = "completed"
    session.total_score = summary.average_score
    session.summary_json = summary.model_dump()
    session.completed_at = datetime.now(timezone.utc)

    db.add(
        ProgressRecord(
            user_id=current_user.id,
            metric="interview_score",
            value=float(summary.average_score),
        )
    )
    db.commit()
    db.refresh(session)

    evaluate_user_badges(db, current_user.id)
    return session


@router.get("/history", response_model=List[InterviewSessionResponse])
def get_interview_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List user's interview sessions."""
    return (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.started_at.desc())
        .all()
    )


@router.get("/{session_id}", response_model=InterviewSessionResponse)
def get_interview_session(
    session_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve a specific interview session."""
    return _get_owned_session(db, session_id, current_user.id)
