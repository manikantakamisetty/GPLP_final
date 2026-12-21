"""Beginner AI generation service using OPENROUTER_API_KEY2 and free OpenRouter models."""

import json
import os
import re
from typing import Any
import httpx
from app.services.rag import _resolve_chat_model, OPENROUTER_CHAT_URL, DEFAULT_CHAT_MODEL
from app.services.web_search import search_remote_jobs, search_web

DIFFICULTY_CREDITS = {
    "easy": 5,
    "moderate": 10,
    "hard": 20,
}


def _get_key2() -> str:
    k2 = os.getenv("OPENROUTER_API_KEY2", "").strip().strip('"').strip("'")
    if k2 and "your-openrouter" not in k2:
        return k2
    return os.getenv("OPENROUTER_API_KEY", "").strip().strip('"').strip("'")


def _call_openrouter_json(prompt: str) -> tuple[Any | None, str]:
    api_key = _get_key2()
    model = _resolve_chat_model(os.getenv("OPENROUTER_MODEL", DEFAULT_CHAT_MODEL))
    if not api_key or "your-openrouter" in api_key:
        return None, "local-fallback"

    try:
        resp = httpx.post(
            OPENROUTER_CHAT_URL,
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "messages": [
                    {
                        "role": "system",
                        "content": "Return ONLY valid JSON with no markdown fences or extra commentary.",
                    },
                    {"role": "user", "content": prompt},
                ],
            },
            timeout=25.0,
        )
        if resp.status_code == 200:
            raw = resp.json()["choices"][0]["message"]["content"].strip()
            cleaned = re.sub(r"^```(?:json)?|```$", "", raw, flags=re.MULTILINE).strip()
            return json.loads(cleaned), f"openrouter:{model}"
    except Exception:
        pass
    return None, "local-fallback"


def generate_beginner_roadmap(domains: list[str], description: str = "") -> dict[str, Any]:
    domain_str = ", ".join(domains) if domains else "Web Development"
    desc_note = f" User goals/notes: {description}." if description.strip() else ""
    prompt = (
        f"Create a 3-path beginner learning roadmap for: {domain_str}.{desc_note} "
        'Return JSON: {"paths": [{"id": "p1", "badge": "In Progress", "title": "...", "desc": "...", '
        '"modules": [{"id": "m1", "title": "...", "topics": ["...", "..."]}]}]}.'
    )
    parsed, provider = _call_openrouter_json(prompt)
    if isinstance(parsed, dict) and isinstance(parsed.get("paths"), list) and parsed["paths"]:
        return {"paths": parsed["paths"], "provider": provider}

    primary = domains[0] if domains else "Web Development"
    return {
        "provider": "local-fallback",
        "paths": [
            {
                "id": "path-1",
                "badge": "In Progress",
                "title": f"1. {primary} Foundations",
                "desc": f"Core concepts, syntax, and tooling for {primary}.",
                "modules": [
                    {"id": "m1", "title": f"Module 1: {primary} Essentials", "topics": ["Core building blocks", "Best practices & debugging", "Mini starter project"]},
                    {"id": "m2", "title": "Module 2: Practical Workflows", "topics": ["Version control with Git", "Testing & deployment basics"]},
                ],
            },
            {
                "id": "path-2",
                "badge": "Up Next",
                "title": f"2. Applied {primary}",
                "desc": "Real-world APIs, databases, and portfolio projects.",
                "modules": [
                    {"id": "m3", "title": "Module 1: End-to-End Project", "topics": ["Architecture & data models", "Authentication & API integration"]},
                ],
            },
            {
                "id": "path-3",
                "badge": "Interview Ready",
                "title": "3. Placement & Interview Prep",
                "desc": "DSA drills, mock interviews, and portfolio polish.",
                "modules": [
                    {"id": "m4", "title": "Module 1: Technical Interviews", "topics": ["Problem-solving patterns", "System walkthroughs"]},
                ],
            },
        ],
    }


def generate_beginner_schedule(topics: list[str], hours: int, domains: list[str], description: str = "") -> dict[str, Any]:
    topic_list = topics or [f"{domains[0] if domains else 'Web Development'} Foundations", "DSA Practice", "Portfolio Project"]
    desc_note = f" User preferences: {description}." if description.strip() else ""
    prompt = (
        f"Create a weekly study schedule for {hours} hours/week covering: {', '.join(topic_list)}.{desc_note} "
        'Return JSON: {"blocks": [{"day": "Mon - Tue", "topic": "...", "hours": "5 hrs"}]}.'
    )
    parsed, provider = _call_openrouter_json(prompt)
    if isinstance(parsed, dict) and isinstance(parsed.get("blocks"), list) and parsed["blocks"]:
        return {"blocks": parsed["blocks"], "provider": provider}

    slots = ["Mon - Tue", "Wed - Thu", "Fri - Sat", "Sunday"]
    per = max(1, round(hours / max(1, len(topic_list))))
    return {
        "provider": "local-fallback",
        "blocks": [
            {"day": slots[i % len(slots)], "topic": t, "hours": f"{per} hrs"}
            for i, t in enumerate(topic_list)
        ],
    }


def generate_beginner_courses(domains: list[str], query: str = "") -> dict[str, Any]:
    target_domains = domains if domains else ["Web Development"]
    domain_str = ", ".join(target_domains)
    web_hits: list[dict[str, str]] = []
    for dom in target_domains[:2]:
        web_hits.extend(search_web(f"{dom} {query} online course coursera edx freecodecamp", max_results=3))

    web_context = "\n".join(f"- {h['title']} ({h['url']}): {h['snippet']}" for h in web_hits)
    prompt = (
        f"Recommend 4 online courses for selected domains ({domain_str}) matching '{query}'. "
        f"Prefer real courses from these web search results:\n{web_context}\n"
        'Return JSON: {"courses": [{"title": "...", "provider": "...", "domain": "...", "duration": "...", "url": "https://..."}]}.'
    )
    parsed, provider = _call_openrouter_json(prompt)
    if isinstance(parsed, dict) and isinstance(parsed.get("courses"), list) and parsed["courses"]:
        return {"courses": parsed["courses"], "provider": provider, "web_results": len(web_hits)}

    if web_hits:
        return {
            "provider": "web-search",
            "web_results": len(web_hits),
            "courses": [
                {
                    "title": h["title"][:90],
                    "provider": "Web Course",
                    "domain": f"{target_domains[0]} · Online",
                    "duration": "Self-paced",
                    "url": h["url"],
                }
                for h in web_hits[:4]
            ],
        }

    primary = target_domains[0]
    return {
        "provider": "local-fallback",
        "web_results": 0,
        "courses": [
            {"title": f"Complete {primary} Bootcamp", "provider": "Coursera", "domain": f"{primary} · 6 Weeks", "url": "https://www.coursera.org/"},
            {"title": "Machine Learning Specialization", "provider": "DeepLearning.AI", "domain": "Machine Learning · 8 Weeks", "url": "https://www.coursera.org/specializations/machine-learning-introduction"},
            {"title": "JavaScript Algorithms & Data Structures", "provider": "freeCodeCamp", "domain": "Web Development · 4 Weeks", "url": "https://www.freecodecamp.org/"},
            {"title": "Practical Deep Learning for Coders", "provider": "fast.ai", "domain": "Machine Learning · 7 Weeks", "url": "https://course.fast.ai/"},
        ],
    }


def search_domain_jobs(domains: list[str], role: str = "beginner", query: str = "") -> dict[str, Any]:
    """Search live jobs or internships from public websites for the user's selected domains."""
    target_domains = domains if domains else ["Web Development"]
    all_jobs: list[dict[str, Any]] = []
    search_q = f"{query} {'internship' if role == 'beginner' else ''}".strip()

    for dom in target_domains[:3]:
        all_jobs.extend(search_remote_jobs(domain=dom, query=search_q, limit=3))

    if not all_jobs:
        primary = target_domains[0]
        all_jobs = [
            {
                "id": "fb-1",
                "title": f"{'Intern' if role == 'beginner' else 'Senior'} {primary} Developer",
                "company": "TechNova Labs",
                "location": "Bengaluru / Remote",
                "domain": primary,
                "experience": "Intern / 0-1 yrs" if role == "beginner" else "3+ yrs",
                "url": "https://remotive.com/",
                "source": "fallback",
                "pay": "Competitive",
            }
        ]

    return {"jobs": all_jobs, "domains": target_domains}


def generate_quiz_question(domain: str, language: str, topic: str, difficulty: str) -> dict[str, Any]:
    diff = difficulty.lower() if difficulty.lower() in DIFFICULTY_CREDITS else "easy"
    credits = DIFFICULTY_CREDITS[diff]
    prompt = (
        f"Generate 1 multiple-choice {diff} difficulty question for domain '{domain}', "
        f"language '{language}', topic '{topic}'. "
        'Return JSON: {"question": "...", "options": ["...", "...", "...", "..."], "correct_index": 0, "explanation": "..."}.'
    )
    parsed, provider = _call_openrouter_json(prompt)
    if (
        isinstance(parsed, dict)
        and isinstance(parsed.get("question"), str)
        and isinstance(parsed.get("options"), list)
        and len(parsed["options"]) >= 2
        and isinstance(parsed.get("correct_index"), int)
    ):
        return {**parsed, "difficulty": diff, "credits": credits, "provider": provider}

    fallbacks = {
        "easy": {
            "question": f"[{domain} · {language}] Which data structure provides O(1) average key lookup?",
            "options": ["Hash Map / Dictionary", "Linked List", "Binary Tree", "Stack"],
            "correct_index": 0,
            "explanation": "Hash maps compute a bucket index from the key in constant average time O(1).",
        },
        "moderate": {
            "question": f"[{domain} · {language}] What is the worst-case time complexity of Merge Sort on n items?",
            "options": ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"],
            "correct_index": 1,
            "explanation": "Merge Sort divides the array in half log(n) times and merges in O(n) at each level.",
        },
        "hard": {
            "question": f"[{domain} · {language}] Why is cosine similarity preferred over Euclidean distance for normalized text embeddings?",
            "options": [
                "It ignores vector length and measures directional alignment",
                "It always runs in O(1) regardless of dimensions",
                "It requires integer-only vectors",
                "It eliminates the need for vector indexes",
            ],
            "correct_index": 0,
            "explanation": "Cosine similarity compares the angle between vectors, capturing semantic orientation independently of magnitude.",
        },
    }
    return {**fallbacks[diff], "difficulty": diff, "credits": credits, "provider": "local-fallback"}
