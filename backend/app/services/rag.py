"""Modular RAG service powered by Supabase pgvector and OpenRouter AI (chat + embeddings)."""

import hashlib
import math
import os
import re
from typing import Any
import httpx
from app.db import IN_MEMORY_DOCS, get_supabase
from app.services.user_context import format_user_context_text, get_user_full_context

OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions"
OPENROUTER_EMBED_URL = "https://openrouter.ai/api/v1/embeddings"
DEFAULT_CHAT_MODEL = "openrouter/free"
DEFAULT_EMBED_MODEL = "nvidia/nemotron-3.5-embed-8b:free"
EMBED_DIM = 1536

# Per-user in-memory embedding fallback: {user_email: [doc_dict, ...]}
IN_MEMORY_USER_EMBEDDINGS: dict[str, list[dict[str, Any]]] = {}


def _tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def _is_free_openrouter_slug(slug: str) -> bool:
    return slug == "openrouter/free" or slug.endswith(":free")


def _resolve_chat_model(raw_model: str) -> str:
    """Return a strictly free OpenRouter chat model slug."""
    cleaned = raw_model.strip().strip('"').strip("'")
    if (
        not cleaned
        or "embed" in cleaned.lower()
        or " " in cleaned
        or "/" not in cleaned
        or not _is_free_openrouter_slug(cleaned)
    ):
        return DEFAULT_CHAT_MODEL
    return cleaned


def _resolve_embed_model(raw_model: str) -> str:
    """Return a strictly free OpenRouter embedding model slug."""
    cleaned = raw_model.strip().strip('"').strip("'")
    if "nemotron" in cleaned.lower() and "embed" in cleaned.lower():
        return DEFAULT_EMBED_MODEL
    if not cleaned or " " in cleaned or "/" not in cleaned or not _is_free_openrouter_slug(cleaned):
        return DEFAULT_EMBED_MODEL
    return cleaned


def _fallback_embedding(text: str, dim: int = EMBED_DIM) -> list[float]:
    """Deterministic normalized bag-of-tokens embedding fallback (1536-dim)."""
    vec = [0.0] * dim
    for token in _tokenize(text):
        idx = int(hashlib.sha256(token.encode()).hexdigest(), 16) % dim
        vec[idx] += 1.0
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


def _cosine_sim(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a)) or 1.0
    nb = math.sqrt(sum(y * y for y in b)) or 1.0
    return dot / (na * nb)


def embed_text(text: str) -> tuple[list[float], str]:
    """Generate an embedding vector using OpenRouter Embeddings API (with local fallback)."""
    api_key = os.getenv("OPENROUTER_API_KEY", "").strip().strip('"').strip("'")
    raw_embed = os.getenv("OPENROUTER_EMBED_MODEL", "") or os.getenv("OPENROUTER_MODEL", "")
    embed_model = _resolve_embed_model(raw_embed)

    if api_key and "your-openrouter" not in api_key:
        try:
            resp = httpx.post(
                OPENROUTER_EMBED_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={"model": embed_model, "input": text},
                timeout=15.0,
            )
            if resp.status_code == 200:
                data = resp.json()
                emb = data["data"][0]["embedding"]
                if isinstance(emb, list) and len(emb) > 0:
                    # Pad or slice to EMBED_DIM so pgvector(1536) always matches
                    if len(emb) < EMBED_DIM:
                        emb = emb + [0.0] * (EMBED_DIM - len(emb))
                    elif len(emb) > EMBED_DIM:
                        emb = emb[:EMBED_DIM]
                    return emb, embed_model
        except Exception:
            pass

    return _fallback_embedding(text), "local-hash-1536"


def upsert_user_embedding(
    user_email: str,
    doc_type: str,
    title: str,
    content: str,
    domain: str = "general",
) -> dict[str, Any]:
    """Embed and store a unique per-user document (profile, chat, or knowledge) in Supabase."""
    vector, embed_model = embed_text(f"{title}\n{content}")
    supabase = get_supabase()

    if supabase is not None:
        try:
            if doc_type == "profile":
                supabase.table("user_embeddings").delete().eq("user_email", user_email).eq("doc_type", "profile").execute()
            res = supabase.table("user_embeddings").insert({
                "user_email": user_email,
                "doc_type": doc_type,
                "title": title,
                "content": content,
                "domain": domain,
                "embedding": vector,
            }).execute()
            if res.data:
                return {**res.data[0], "embed_model": embed_model, "storage": "supabase"}
        except Exception:
            pass

    bucket = IN_MEMORY_USER_EMBEDDINGS.setdefault(user_email, [])
    if doc_type == "profile":
        bucket[:] = [item for item in bucket if item.get("doc_type") != "profile"]
    entry = {
        "id": f"ue-{len(bucket) + 1}",
        "user_email": user_email,
        "doc_type": doc_type,
        "title": title,
        "content": content,
        "domain": domain,
        "embedding": vector,
        "embed_model": embed_model,
        "storage": "memory",
    }
    bucket.append(entry)
    return entry


def ingest_document(title: str, content: str, domain: str = "general", user_email: str = "global") -> dict[str, Any]:
    """Ingest a knowledge document with embeddings into Supabase or local store."""
    return upsert_user_embedding(
        user_email=user_email,
        doc_type="knowledge",
        title=title,
        content=content,
        domain=domain,
    )


def retrieve_relevant_docs(query: str, user_email: str = "global", top_k: int = 5) -> list[dict[str, Any]]:
    """Retrieve top_k semantically similar documents scoped to user_email + global knowledge."""
    query_vec, _ = embed_text(query)
    supabase = get_supabase()

    if supabase is not None:
        try:
            res = supabase.rpc(
                "match_user_embeddings",
                {
                    "query_embedding": query_vec,
                    "match_user_email": user_email,
                    "match_count": top_k,
                },
            ).execute()
            if res.data:
                return [
                    row for row in res.data
                    if row.get("user_email") in (user_email, "global", None)
                ]
        except Exception:
            pass

    # Local cosine-similarity fallback over user's unique embeddings + global docs
    candidates: list[dict[str, Any]] = []
    candidates.extend(IN_MEMORY_USER_EMBEDDINGS.get(user_email, []))
    if user_email != "global":
        candidates.extend(IN_MEMORY_USER_EMBEDDINGS.get("global", []))
    for doc in IN_MEMORY_DOCS:
        vec, _ = embed_text(f"{doc['title']}\n{doc['content']}")
        candidates.append({**doc, "doc_type": "knowledge", "user_email": "global", "embedding": vec})

    scored = [(_cosine_sim(query_vec, c.get("embedding", [])), c) for c in candidates]
    scored.sort(key=lambda x: x[0], reverse=True)
    return [
        {k: v for k, v in item.items() if k != "embedding"}
        for _, item in scored[:top_k]
    ]


def query_rag(
    query: str,
    role: str | None = None,
    domains: list[str] | None = None,
    user_email: str = "global",
) -> dict[str, Any]:
    """Retrieve user's isolated DB context + embeddings (profile + chat + knowledge), answer via OpenRouter, and embed this chat turn."""
    sources = retrieve_relevant_docs(query, user_email=user_email, top_k=5)
    user_ctx = get_user_full_context(user_email)
    user_ctx_text = format_user_context_text(user_ctx)

    context_snippets = "\n".join(
        f"- [{s.get('doc_type', 'knowledge').upper()}] **{s['title']}**: {s['content']}"
        for s in sources
    )
    role_note = f"Role: {role.title()}" if role else "Role: General"
    domain_note = f"Domains: {', '.join(domains)}" if domains else "Domains: General"

    api_key = os.getenv("OPENROUTER_API_KEY", "").strip().strip('"').strip("'")
    model = _resolve_chat_model(os.getenv("OPENROUTER_MODEL", DEFAULT_CHAT_MODEL))

    answer: str | None = None
    provider = "local-fallback"

    if api_key and "your-openrouter" not in api_key:
        system_prompt = (
            "You are the PlacementPro AI Career Assistant. Answer concisely and accurately using ONLY "
            "the current user's stored profile/state below, their retrieved embeddings, and career knowledge base. "
            f"Never reference any other user. {role_note}. {domain_note}."
        )
        user_prompt = (
            f"=== USER PROFILE & STORED DATA ({user_email}) ===\n{user_ctx_text}\n\n"
            f"=== RETRIEVED KNOWLEDGE & MEMORY ===\n{context_snippets}\n\n"
            f"Question: {query}"
        )
        try:
            resp = httpx.post(
                OPENROUTER_CHAT_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
                timeout=20.0,
            )
            if resp.status_code == 200:
                data = resp.json()
                answer = data["choices"][0]["message"]["content"]
                provider = "openrouter"
        except Exception:
            answer = None

    if answer is None:
        domain_suffix = f" in {', '.join(domains)}" if domains else ""
        answer = (
            f"Tailored for your **{role.title() if role else 'Career'}** track"
            f"{domain_suffix}:\n\n"
            f"Your Profile & Stored Data:\n{user_ctx_text}\n\n"
            f"Knowledge Base Matches:\n{context_snippets}"
        )

    # Store this chat turn as a unique embedding for this user
    if user_email and user_email != "global":
        upsert_user_embedding(
            user_email=user_email,
            doc_type="chat",
            title=f"Chat: {query[:60]}",
            content=f"User asked: {query}\nAssistant answered: {answer}",
            domain=(domains[0] if domains else "general"),
        )

    return {
        "answer": answer,
        "sources": sources,
        "provider": provider,
        "model": model,
    }
