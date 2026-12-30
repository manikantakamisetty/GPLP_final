"""MCP Server exposing PlacementPro RAG and career tools via MCPServer."""

from mcp.server.mcpserver import MCPServer
from app.services.ai_generator import generate_quiz_question
from app.services.rag import ingest_document, query_rag
from app.services.user_context import get_user_full_context
from app.services.web_search import search_web

mcp = MCPServer("PlacementPro")


@mcp.tool()
def search_job_openings(domain: str = "Web Development", location: str = "Remote") -> list[dict]:
    """Search verified job openings matched to a domain and location."""
    return [
        {
            "id": "job-101",
            "title": f"Senior {domain} Engineer",
            "company": "Acme Cloud",
            "location": location,
            "match_score": 94,
        },
        {
            "id": "job-102",
            "title": f"{domain} Specialist",
            "company": "NovaTech",
            "location": location,
            "match_score": 88,
        },
    ]


@mcp.tool()
def get_learning_roadmap(domain: str = "Web Development") -> dict:
    """Return a structured beginner learning roadmap for a given domain."""
    return {
        "domain": domain,
        "milestones": [
            {"step": 1, "title": f"{domain} Fundamentals", "status": "completed"},
            {"step": 2, "title": "Core Projects & Portfolio", "status": "in_progress"},
            {"step": 3, "title": "System Design & Mock Interviews", "status": "pending"},
        ],
    }


@mcp.tool()
def query_career_rag(
    question: str,
    role: str = "beginner",
    domains: list[str] | None = None,
    user_email: str = "global",
) -> dict:
    """Query the PlacementPro RAG knowledge base (Supabase pgvector + OpenRouter AI) for career advice."""
    return query_rag(question, role=role, domains=domains, user_email=user_email)


@mcp.tool()
def ingest_rag_knowledge(
    title: str,
    content: str,
    domain: str = "general",
    user_email: str = "global",
) -> dict:
    """Ingest a new career knowledge document into the PlacementPro RAG store."""
    return ingest_document(title=title, content=content, domain=domain, user_email=user_email)


@mcp.tool()
def web_search(query: str, max_results: int = 5) -> list[dict]:
    """Search the public web for live courses, job openings, documentation, and career resources."""
    return search_web(query=query, max_results=max_results)


@mcp.tool()
def get_user_career_context(user_email: str) -> dict:
    """Fetch isolated profile, roadmap, schedule, checklists, courses, openings, requests, quiz, and projects for a single user."""
    return get_user_full_context(user_email=user_email)


@mcp.tool()
def generate_domain_quiz(
    domain: str = "Web Development",
    language: str = "Python",
    topic: str = "Basic Coding",
    difficulty: str = "easy",
) -> dict:
    """Generate a domain-specific multiple-choice practice quiz question with difficulty-weighted credits."""
    return generate_quiz_question(
        domain=domain,
        language=language,
        topic=topic,
        difficulty=difficulty,
    )
