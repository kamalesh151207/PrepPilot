from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class SectionScores(BaseModel):
    summary: int = Field(..., ge=0, le=100)
    skills: int = Field(..., ge=0, le=100)
    projects: int = Field(..., ge=0, le=100)
    education: int = Field(..., ge=0, le=100)
    formatting: int = Field(..., ge=0, le=100)


class ResumeFeedback(BaseModel):
    strengths: List[str] = []
    weaknesses: List[str] = []
    missing_skills: List[str] = []
    improvement_suggestions: List[str] = []
    role_alignment: str = ""


class RewrittenBullet(BaseModel):
    original: str
    improved: str
    explanation: str


class StructuredResumeAnalysis(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    section_scores: SectionScores
    feedback: ResumeFeedback
    rewritten_bullets: List[RewrittenBullet] = []


class ResumeAnalysisResponse(BaseModel):
    id: str
    resume_id: str
    overall_score: int
    section_scores: Dict[str, int]
    feedback_json: ResumeFeedback
    rewritten_bullets_json: List[RewrittenBullet]
    created_at: datetime

    model_config = {"from_attributes": True}


class ResumeResponse(BaseModel):
    id: str
    filename: str
    file_url: str
    target_role: str
    created_at: datetime
    latest_analysis: Optional[ResumeAnalysisResponse] = None

    model_config = {"from_attributes": True}


class ResumeReanalyzeRequest(BaseModel):
    target_role: Optional[str] = Field(None, min_length=2, max_length=128)
