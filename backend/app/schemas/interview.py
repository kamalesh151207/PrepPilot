from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class StartInterviewRequest(BaseModel):
    role: str = Field(..., min_length=2, max_length=128)
    category: str = Field(..., pattern="^(Technical|HR)$")
    difficulty: str = Field("medium", pattern="^(easy|medium|hard)$")
    question_count: int = Field(8, ge=1, le=15)


class AnswerFeedback(BaseModel):
    score: float = Field(..., ge=0, le=10)
    good_points: List[str] = []
    missing_concepts: List[str] = []
    improvements: List[str] = []
    sample_strong_answer: str = ""


class SubmitAnswerRequest(BaseModel):
    question_index: int = Field(..., ge=0)
    answer: str = Field(..., min_length=1, max_length=8000)
    wpm: Optional[int] = Field(None, ge=0, le=500)
    filler_words: Optional[int] = Field(None, ge=0, le=500)


class SkipQuestionRequest(BaseModel):
    question_index: int = Field(..., ge=0)


class InterviewAnswerResponse(BaseModel):
    id: str
    question_index: int
    question: str
    answer: Optional[str] = None
    score: Optional[float] = None
    feedback_json: Optional[AnswerFeedback] = None
    skipped: bool
    wpm: Optional[int] = None
    filler_words: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class InterviewSummary(BaseModel):
    total_score: float
    average_score: float
    answered_count: int
    skipped_count: int
    strengths: List[str] = []
    weak_topics: List[str] = []
    recommendations: List[str] = []


class InterviewSessionResponse(BaseModel):
    id: str
    role: str
    category: str
    difficulty: str
    total_score: Optional[float] = None
    question_count: int
    status: str
    summary_json: Optional[InterviewSummary] = None
    started_at: datetime
    completed_at: Optional[datetime] = None
    answers: List[InterviewAnswerResponse] = []

    model_config = {"from_attributes": True}
