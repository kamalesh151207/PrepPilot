from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.question import QuestionAttempt, QuestionBank
from app.models.user import User
from app.schemas.question import QuestionAttemptRequest, QuestionResponse

router = APIRouter(prefix="/questions", tags=["Question Bank"])


@router.get("", response_model=List[QuestionResponse])
def list_questions(
    category: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    difficulty: Optional[str] = Query(None),
    topic: Optional[str] = Query(None),
    company: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    bookmarked_only: bool = Query(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Filterable question bank with user bookmark and completion status."""
    query = db.query(QuestionBank)
    if category:
        query = query.filter(QuestionBank.category == category)
    if role:
        query = query.filter(QuestionBank.role == role)
    if difficulty:
        query = query.filter(QuestionBank.difficulty == difficulty)
    if topic:
        query = query.filter(QuestionBank.topic.ilike(f"%{topic}%"))
    if company:
        query = query.filter(QuestionBank.company_tag.ilike(f"%{company}%"))
    if search:
        query = query.filter(
            or_(
                QuestionBank.question.ilike(f"%{search}%"),
                QuestionBank.topic.ilike(f"%{search}%"),
            )
        )

    questions = query.all()
    attempts = (
        db.query(QuestionAttempt)
        .filter(QuestionAttempt.user_id == current_user.id)
        .all()
    )
    attempt_map = {a.question_id: a for a in attempts}

    results: List[QuestionResponse] = []
    for q in questions:
        att = attempt_map.get(q.id)
        bookmarked = att.bookmarked if att else False
        completed = att.completed if att else False
        if bookmarked_only and not bookmarked:
            continue
        results.append(
            QuestionResponse(
                id=q.id,
                question=q.question,
                category=q.category,
                topic=q.topic,
                difficulty=q.difficulty,
                role=q.role,
                company_tag=q.company_tag,
                explanation=q.explanation,
                source_reference=q.source_reference,
                bookmarked=bookmarked,
                completed=completed,
                user_notes=att.user_notes if att else None,
            )
        )
    return results


@router.post("/{question_id}/attempt", response_model=QuestionResponse)
def record_question_attempt(
    question_id: str,
    payload: QuestionAttemptRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Bookmark, mark completed, or save notes for a question."""
    q = db.query(QuestionBank).filter(QuestionBank.id == question_id).first()
    if not q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    att = (
        db.query(QuestionAttempt)
        .filter(
            QuestionAttempt.user_id == current_user.id,
            QuestionAttempt.question_id == question_id,
        )
        .first()
    )
    if not att:
        att = QuestionAttempt(user_id=current_user.id, question_id=question_id)
        db.add(att)

    if payload.bookmarked is not None:
        att.bookmarked = payload.bookmarked
    if payload.completed is not None:
        att.completed = payload.completed
    if payload.user_notes is not None:
        att.user_notes = payload.user_notes

    db.commit()
    db.refresh(att)

    return QuestionResponse(
        id=q.id,
        question=q.question,
        category=q.category,
        topic=q.topic,
        difficulty=q.difficulty,
        role=q.role,
        company_tag=q.company_tag,
        explanation=q.explanation,
        source_reference=q.source_reference,
        bookmarked=att.bookmarked,
        completed=att.completed,
        user_notes=att.user_notes,
    )
