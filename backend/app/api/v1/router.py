from fastapi import APIRouter

from app.api.v1 import (
    admin,
    auth,
    dashboard,
    interview,
    onboarding,
    progress,
    questions,
    resume,
    settings,
    skill_gaps,
    weekly_plan,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(onboarding.router)
api_router.include_router(resume.router)
api_router.include_router(interview.router)
api_router.include_router(dashboard.router)
api_router.include_router(skill_gaps.router)
api_router.include_router(weekly_plan.router)
api_router.include_router(progress.router)
api_router.include_router(questions.router)
api_router.include_router(settings.router)
api_router.include_router(admin.router)
