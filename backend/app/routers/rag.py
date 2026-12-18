"""RAG API endpoints for AI Career Assistant."""

from fastapi import APIRouter
from pydantic import BaseModel
from app.services.rag import ingest_document, query_rag

router = APIRouter(prefix="/api/rag", tags=["rag"])


class RagQueryRequest(BaseModel):
    query: str
    role: str | None = None
    domains: list[str] | None = None


class RagIngestRequest(BaseModel):
    title: str
    content: str
    domain: str = "general"


@router.post("/query")
def rag_query(payload: RagQueryRequest):
    return query_rag(payload.query, role=payload.role, domains=payload.domains)


@router.post("/ingest")
def rag_ingest(payload: RagIngestRequest):
    doc = ingest_document(payload.title, payload.content, payload.domain)
    return {"status": "ingested", "document": doc}
