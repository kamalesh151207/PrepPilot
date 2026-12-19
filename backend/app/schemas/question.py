from typing import Optional
from pydantic import BaseModel, Field


class QuestionResponse(BaseModel):
    id: str
    question: str
    category: str
    topic: str
    difficulty: str
    role: str
    company_tag: Optional[str] = None
    explanation: str
    source_reference: Optional[str] = None
    bookmarked: bool = False
    completed: bool = False
    user_notes: Optional[str] = None


class QuestionAttemptRequest(BaseModel):
    bookmarked: Optional[bool] = None
    completed: Optional[bool] = None
    user_notes: Optional[str] = Field(None, max_length=2000)
