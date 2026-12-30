"""Strict per-user context loader for AI Career Assistant (RAG) and MCP tools."""

from typing import Any
from app.db import IN_MEMORY_USERS, get_supabase

# Shared in-memory state fallback (used when Supabase user_state column is unavailable or offline)
IN_MEMORY_USER_STATES: dict[str, dict[str, Any]] = {}


def get_user_full_context(user_email: str) -> dict[str, Any]:
    """Return all stored profile, AI, checklist, likes, requests, quiz, and project data ONLY for user_email."""
    if not user_email or user_email == "global":
        return {}

    row: dict[str, Any] = {}
    supabase = get_supabase()
    if supabase is not None:
        try:
            res = supabase.table("profiles").select("*").eq("email", user_email).limit(1).execute()
            if res.data:
                row = res.data[0]
        except Exception:
            row = {}

    if not row:
        row = IN_MEMORY_USERS.get(user_email, {})

    raw_state: dict[str, Any] = {}
    if isinstance(row.get("user_state"), dict) and row.get("user_state"):
        raw_state = row["user_state"]
    elif user_email in IN_MEMORY_USER_STATES:
        raw_state = IN_MEMORY_USER_STATES[user_email]

    profile_details = raw_state.get("profile_details") or {}
    return {
        "user_email": user_email,
        "profile": {
            "full_name": profile_details.get("fullName") or row.get("full_name", ""),
            "email": profile_details.get("email") or row.get("email", user_email),
            "role": row.get("role"),
            "domains": row.get("domains", []),
            "headline": profile_details.get("headline", ""),
            "portfolio": profile_details.get("portfolio", ""),
            "github": profile_details.get("github", ""),
            "linkedin": profile_details.get("linkedin", ""),
            "location": profile_details.get("location", ""),
            "phone": profile_details.get("phone", ""),
            "credits": row.get("credits", 0),
            "project_credits": row.get("project_credits", 0),
            "collaboration_credits": row.get("collaboration_credits", 0),
            "quiz_credits": row.get("quiz_credits", 0),
            "domain_credits": row.get("domain_credits", {}),
        },
        "roadmap_description": raw_state.get("roadmap_description", ""),
        "latest_roadmap": raw_state.get("latest_roadmap", []),
        "schedule_description": raw_state.get("schedule_description", ""),
        "latest_schedule": raw_state.get("latest_schedule", []),
        "schedule_checklist": raw_state.get("schedule_checklist", []),
        "custom_checklist": raw_state.get("custom_checklist", []),
        "liked_courses": raw_state.get("liked_course_items") or raw_state.get("liked_courses", []),
        "applied_courses": raw_state.get("applied_courses", []),
        "available_courses": raw_state.get("latest_courses", []),
        "liked_openings": raw_state.get("liked_opening_items") or raw_state.get("liked_openings", []),
        "applied_openings": raw_state.get("applied_jobs", []),
        "available_openings": raw_state.get("latest_jobs", []),
        "pending_requests": raw_state.get("pending_requests", []),
        "accepted_requests": raw_state.get("accepted_requests", []),
        "posted_requests": raw_state.get("posted_requests", []),
        "completed_questions": raw_state.get("completed_questions", []),
        "liked_questions": raw_state.get("liked_question_items") or raw_state.get("liked_questions", []),
        "posted_projects": raw_state.get("own_projects", []),
        "liked_projects": raw_state.get("liked_projects", []),
        "awarded_projects": raw_state.get("awarded_projects", []),
        "own_collaborations": raw_state.get("own_collaborations", []),
    }


def format_user_context_text(ctx: dict[str, Any]) -> str:
    """Format a user's isolated context dict into readable text for the AI prompt."""
    if not ctx:
        return "No user-specific profile or state found."

    p = ctx.get("profile", {})
    lines = [
        f"User Email: {ctx.get('user_email')}",
        f"Name: {p.get('full_name')} | Role: {p.get('role')} | Domains: {', '.join(p.get('domains') or [])}",
        f"Headline: {p.get('headline')} | Location: {p.get('location')} | Phone: {p.get('phone')}",
        f"Links: GitHub={p.get('github')} | LinkedIn={p.get('linkedin')} | Portfolio={p.get('portfolio')}",
        f"Credits: Total={p.get('credits')} (Quiz={p.get('quiz_credits')}, Collaboration={p.get('collaboration_credits')}, Project={p.get('project_credits')})",
        f"Domain Credits: {p.get('domain_credits')}",
        f"Roadmap Description: {ctx.get('roadmap_description')}",
        f"Latest Roadmap Paths: {[r.get('title') for r in (ctx.get('latest_roadmap') or []) if isinstance(r, dict)]}",
        f"Schedule Description: {ctx.get('schedule_description')}",
        f"Latest Schedule: {ctx.get('latest_schedule')}",
        f"Schedule Checklist: {ctx.get('schedule_checklist')}",
        f"Custom Checklist: {ctx.get('custom_checklist')}",
        f"Liked Courses: {ctx.get('liked_courses')}",
        f"Applied Courses: {ctx.get('applied_courses')}",
        f"Available Courses: {ctx.get('available_courses')}",
        f"Liked Openings: {ctx.get('liked_openings')}",
        f"Applied Openings: {ctx.get('applied_openings')}",
        f"Available Openings: {ctx.get('available_openings')}",
        f"Pending Requests: {ctx.get('pending_requests')}",
        f"Accepted Requests: {ctx.get('accepted_requests')}",
        f"Posted Requests: {ctx.get('posted_requests')}",
        f"Completed Questions: {ctx.get('completed_questions')}",
        f"Liked Questions: {ctx.get('liked_questions')}",
        f"Posted Projects: {ctx.get('posted_projects')}",
        f"Liked Projects: {ctx.get('liked_projects')}",
        f"Awarded Projects: {ctx.get('awarded_projects')}",
    ]
    return "\n".join(lines)
