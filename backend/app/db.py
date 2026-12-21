"""Supabase client and in-memory fallback store for PlacementPro."""

import os
from typing import Any, Optional
from urllib.parse import urlparse
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().strip('"').strip("'")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "").strip().strip('"').strip("'")

_supabase_client: Optional[Any] = None


def _is_valid_supabase_url(url: str) -> bool:
    if not url or "your-project-id" in url:
        return False
    parsed = urlparse(url)
    return parsed.scheme in ("http", "https") and bool(parsed.netloc)


if _is_valid_supabase_url(SUPABASE_URL) and SUPABASE_KEY and "your-supabase" not in SUPABASE_KEY:
    try:
        from supabase import create_client
        parsed_sb = urlparse(SUPABASE_URL)
        base_supabase_url = f"{parsed_sb.scheme}://{parsed_sb.netloc}"
        _supabase_client = create_client(base_supabase_url, SUPABASE_KEY)
    except Exception:
        _supabase_client = None


def get_supabase() -> Optional[Any]:
    """Return the configured Supabase client, or None if using local fallback."""
    return _supabase_client


# In-memory fallback store when Supabase credentials are not yet configured
IN_MEMORY_USERS: dict[str, dict[str, Any]] = {}
IN_MEMORY_DOCS: list[dict[str, Any]] = [
    {
        "id": "doc-1",
        "title": "Web Development Placement Roadmap",
        "domain": "Web Development",
        "content": (
            "Master HTML5, CSS3, TypeScript, React, and REST/FastAPI backends. "
            "Build 3 deployed full-stack projects with authentication and database persistence."
        ),
    },
    {
        "id": "doc-2",
        "title": "Machine Learning & RAG Engineering Guide",
        "domain": "Machine Learning",
        "content": (
            "Learn Python, NumPy, PyTorch, vector embeddings, and Retrieval-Augmented Generation (RAG). "
            "Expose tools via Model Context Protocol (MCP) servers for agentic workflows."
        ),
    },
    {
        "id": "doc-3",
        "title": "Veteran Interview & LinkedIn Optimization",
        "domain": "Career",
        "content": (
            "Quantify impact in your headline and experience bullets. Contribute to open-source "
            "repositories and complete domain quizzes to boost your PlacementPro developer credits."
        ),
    },
]
