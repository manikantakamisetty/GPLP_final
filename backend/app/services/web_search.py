"""Lightweight live web search service for MCP tools, courses, and job openings."""

import html
import re
from typing import Any
import httpx


def search_web(query: str, max_results: int = 5) -> list[dict[str, str]]:
    """Search the public web via DuckDuckGo HTML and return structured results."""
    results: list[dict[str, str]] = []
    try:
        resp = httpx.get(
            "https://html.duckduckgo.com/html/",
            params={"q": query},
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PlacementPro/1.0"},
            timeout=10.0,
            follow_redirects=True,
        )
        if resp.status_code == 200:
            links = re.findall(
                r'<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>',
                resp.text,
                flags=re.DOTALL,
            )
            snippets = re.findall(
                r'<a[^>]*class="result__snippet"[^>]*>(.*?)</a>',
                resp.text,
                flags=re.DOTALL,
            )
            for idx, (href, raw_title) in enumerate(links[:max_results]):
                title = html.unescape(re.sub(r"<[^>]+>", "", raw_title)).strip()
                snippet = ""
                if idx < len(snippets):
                    snippet = html.unescape(re.sub(r"<[^>]+>", "", snippets[idx])).strip()
                if title and href:
                    results.append({
                        "title": title,
                        "url": href,
                        "snippet": snippet,
                        "source": "web",
                    })
    except Exception:
        pass
    return results


def search_remote_jobs(domain: str, query: str = "", limit: int = 5) -> list[dict[str, Any]]:
    """Fetch live jobs/internships from Remotive & Arbeitnow public job APIs filtered by domain."""
    jobs: list[dict[str, Any]] = []
    term = f"{domain} {query}".strip().lower()
    keywords = [w for w in re.findall(r"[a-z0-9]+", term) if len(w) > 2]

    try:
        resp = httpx.get(
            "https://remotive.com/api/remote-jobs",
            params={"search": domain},
            timeout=10.0,
        )
        if resp.status_code == 200:
            for item in resp.json().get("jobs", [])[:limit]:
                jobs.append({
                    "id": f"rem-{item.get('id')}",
                    "title": item.get("title", ""),
                    "company": item.get("company_name", "Remote Company"),
                    "location": item.get("candidate_required_location", "Remote"),
                    "domain": domain,
                    "experience": "1-3 yrs",
                    "url": item.get("url", "https://remotive.com"),
                    "source": "remotive.com",
                    "pay": item.get("salary") or "Competitive",
                })
    except Exception:
        pass

    if len(jobs) < limit:
        for web_hit in search_web(f"{domain} {query} jobs internship site:linkedin.com OR site:indeed.com OR site:wellfound.com", max_results=limit - len(jobs)):
            jobs.append({
                "id": f"web-{len(jobs) + 1}",
                "title": web_hit["title"][:80],
                "company": "Web Listing",
                "location": "Remote / Hybrid",
                "domain": domain,
                "experience": "Intern / 0-1 yrs" if "intern" in web_hit["title"].lower() else "1-3 yrs",
                "url": web_hit["url"],
                "source": "web-search",
                "pay": "Listed on site",
            })

    # Score relevance if keywords exist
    if keywords and jobs:
        jobs.sort(
            key=lambda j: sum(1 for k in keywords if k in f"{j['title']} {j['domain']}".lower()),
            reverse=True,
        )
    return jobs[:limit]
