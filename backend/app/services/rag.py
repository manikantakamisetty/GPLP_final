"""Modular RAG service for PlacementPro AI Career Assistant."""

import re
from typing import Any
from app.db import IN_MEMORY_DOCS, get_supabase


def _tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def ingest_document(title: str, content: str, domain: str = "general") -> dict[str, Any]:
    """Ingest a document into Supabase (if configured) or the in-memory store."""
    supabase = get_supabase()
    doc = {"title": title, "content": content, "domain": domain}
    if supabase is not None:
        res = supabase.table("rag_documents").insert(doc).execute()
        if res.data:
            return res.data[0]
    new_doc = {"id": f"doc-{len(IN_MEMORY_DOCS) + 1}", **doc}
    IN_MEMORY_DOCS.append(new_doc)
    return new_doc


def retrieve_relevant_docs(query: str, top_k: int = 3) -> list[dict[str, Any]]:
    """Retrieve top_k documents matching the query."""
    supabase = get_supabase()
    docs: list[dict[str, Any]] = IN_MEMORY_DOCS
    if supabase is not None:
        res = supabase.table("rag_documents").select("*").execute()
        if res.data:
            docs = res.data

    q_tokens = _tokenize(query)
    scored: list[tuple[int, dict[str, Any]]] = []
    for doc in docs:
        d_tokens = _tokenize(f"{doc.get('title', '')} {doc.get('content', '')} {doc.get('domain', '')}")
        score = len(q_tokens & d_tokens)
        scored.append((score, doc))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [doc for score, doc in scored[:top_k] if score > 0] or docs[:1]


def query_rag(query: str, role: str | None = None, domains: list[str] | None = None) -> dict[str, Any]:
    """Generate a context-grounded answer for the AI Career Assistant."""
    sources = retrieve_relevant_docs(query)
    context_snippets = "\n".join(f"- **{s['title']}**: {s['content']}" for s in sources)
    role_note = f"Tailored for your **{role.title()}** track" if role else "Career guidance"
    domain_note = f" in {', '.join(domains)}" if domains else ""

    answer = (
        f"{role_note}{domain_note}:\n\n"
        f"Based on your query *\"{query}\"*, here is what our knowledge base recommends:\n\n"
        f"{context_snippets}"
    )
    return {"answer": answer, "sources": sources}
