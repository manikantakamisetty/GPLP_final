"""MCP Server exposing PlacementPro tools via FastMCP."""

from mcp.server.mcpserver import MCPServer
from app.services.rag import query_rag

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
def query_career_rag(question: str, role: str = "beginner") -> dict:
    """Query the PlacementPro RAG knowledge base for career advice."""
    return query_rag(question, role=role)
