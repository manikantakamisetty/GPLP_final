"""RAG API endpoints for AI Career Assistant & per-user embeddings."""

from fastapi import APIRouter
from pydantic import BaseModel
from app.services.rag import ingest_document, query_rag, upsert_user_embedding

router = APIRouter(prefix="/api/rag", tags=["rag"])


class RagQueryRequest(BaseModel):
    query: str
    role: str | None = None
    domains: list[str] | None = None
    user_email: str = "global"


class RagIngestRequest(BaseModel):
    title: str
    content: str
    domain: str = "general"
    user_email: str = "global"


class ProfileEmbedRequest(BaseModel):
    user_email: str
    full_name: str
    headline: str = ""
    portfolio: str = ""
    github: str = ""
    linkedin: str = ""
    location: str = ""
    role: str | None = None
    domains: list[str] = []


@router.post("/query")
def rag_query(payload: RagQueryRequest):
    return query_rag(
        payload.query,
        role=payload.role,
        domains=payload.domains,
        user_email=payload.user_email,
    )


@router.post("/ingest")
def rag_ingest(payload: RagIngestRequest):
    doc = ingest_document(
        payload.title,
        payload.content,
        domain=payload.domain,
        user_email=payload.user_email,
    )
    return {"status": "ingested", "document": doc}


@router.post("/profile")
def embed_user_profile(payload: ProfileEmbedRequest):
    """Embed and store a user's unique profile details for personalized RAG."""
    content = (
        f"Name: {payload.full_name}. "
        f"Role: {payload.role or 'unspecified'}. "
        f"Domains: {', '.join(payload.domains) or 'unspecified'}. "
        f"Headline: {payload.headline}. "
        f"Location: {payload.location}. "
        f"GitHub: {payload.github}. LinkedIn: {payload.linkedin}. Portfolio: {payload.portfolio}."
    )
    doc = upsert_user_embedding(
        user_email=payload.user_email,
        doc_type="profile",
        title=f"User Profile — {payload.full_name}",
        content=content,
        domain=(payload.domains[0] if payload.domains else "general"),
    )
    return {"status": "embedded", "embed_model": doc.get("embed_model"), "storage": doc.get("storage")}
