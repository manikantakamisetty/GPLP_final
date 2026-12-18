"""Role-adaptive dashboard endpoints for Beginner and Veteran tracks."""

from fastapi import APIRouter, Query

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/beginner")
def get_beginner_dashboard(domains: str = Query(default="Web Development")):
    domain_list = [d.strip() for d in domains.split(",") if d.strip()]
    primary = domain_list[0] if domain_list else "Web Development"
    return {
        "roadmap": [
            {"id": 1, "title": f"{primary} Core Foundations", "progress": 100, "status": "Completed"},
            {"id": 2, "title": "Full-Stack API & Database Integration", "progress": 60, "status": "In Progress"},
            {"id": 3, "title": "System Design & Mock Interviews", "progress": 0, "status": "Upcoming"},
        ],
        "schedule": [
            {"day": "Mon", "task": "DSA Practice — Arrays & Hashing", "time": "6:00 PM"},
            {"day": "Wed", "task": f"{primary} Portfolio Project", "time": "7:00 PM"},
            {"day": "Fri", "task": "Mock Technical Interview", "time": "5:30 PM"},
        ],
        "checklist": [
            {"id": "c1", "label": "Complete GitHub README & live demo", "done": True},
            {"id": "c2", "label": "Pass 2 domain skill quizzes", "done": False},
            {"id": "c3", "label": "Optimize LinkedIn headline", "done": False},
        ],
        "courses": [
            {"id": "cr1", "title": f"Modern {primary} Bootcamp", "provider": "PlacementPro", "duration": "12h"},
            {"id": "cr2", "title": "FastAPI + MCP Server Engineering", "provider": "PlacementPro", "duration": "6h"},
        ],
    }


@router.get("/veteran")
def get_veteran_dashboard(domains: str = Query(default="Web Development")):
    domain_list = [d.strip() for d in domains.split(",") if d.strip()]
    primary = domain_list[0] if domain_list else "Web Development"
    return {
        "openings": [
            {
                "id": "job-1",
                "title": f"Senior {primary} Engineer",
                "company": "Acme Cloud",
                "location": "Remote / Hybrid",
                "salary": "$145k - $175k",
                "match": "94% Match",
            },
            {
                "id": "job-2",
                "title": f"Staff {primary} Architect",
                "company": "NovaTech",
                "location": "Bengaluru / Remote",
                "salary": "$160k - $190k",
                "match": "89% Match",
            },
        ],
        "standing": {
            "projects": 2,
            "quiz_credits": 85,
            "total": 120,
            "percentile": "Top 12%",
        },
        "contributions": [
            {"id": "oss-1", "repo": "fastapi/fastapi", "issue": "Improve OpenAPI schema docs", "credits": 40},
            {"id": "oss-2", "repo": "modelcontextprotocol/python-sdk", "issue": "Add FastMCP example", "credits": 50},
        ],
    }
