"""Beginner AI generation endpoints powered by OPENROUTER_API_KEY2."""

from fastapi import APIRouter
from pydantic import BaseModel
from app.services.ai_generator import (
    generate_beginner_courses,
    generate_beginner_roadmap,
    generate_beginner_schedule,
    generate_quiz_question,
    search_domain_jobs,
)

router = APIRouter(prefix="/api/ai", tags=["ai"])


class RoadmapRequest(BaseModel):
    domains: list[str] = ["Web Development"]
    description: str = ""


class ScheduleRequest(BaseModel):
    topics: list[str] = []
    hours: int = 15
    domains: list[str] = ["Web Development"]
    description: str = ""


class CoursesRequest(BaseModel):
    domains: list[str] = ["Web Development"]
    query: str = ""


class JobsSearchRequest(BaseModel):
    domains: list[str] = ["Web Development"]
    role: str = "beginner"
    query: str = ""


class QuizRequest(BaseModel):
    domain: str = "Web Development"
    language: str = "Python"
    topic: str = "Basic Coding"
    difficulty: str = "easy"


@router.post("/roadmap")
def ai_roadmap(payload: RoadmapRequest):
    return generate_beginner_roadmap(payload.domains, payload.description)


@router.post("/schedule")
def ai_schedule(payload: ScheduleRequest):
    return generate_beginner_schedule(payload.topics, payload.hours, payload.domains, payload.description)


@router.post("/courses")
def ai_courses(payload: CoursesRequest):
    return generate_beginner_courses(payload.domains, payload.query)


@router.post("/jobs")
def ai_jobs(payload: JobsSearchRequest):
    return search_domain_jobs(payload.domains, payload.role, payload.query)


@router.post("/quiz")
def ai_quiz(payload: QuizRequest):
    return generate_quiz_question(payload.domain, payload.language, payload.topic, payload.difficulty)
