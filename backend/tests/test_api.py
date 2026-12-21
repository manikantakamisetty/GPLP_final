from fastapi.testclient import TestClient
from app.main import app
from app.db import get_supabase

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_auth_onboarding_and_all_domain_credits():
    email = "alex.test@example.com"
    sb = get_supabase()
    if sb is not None:
        try:
            sb.table("profiles").delete().eq("email", email).execute()
        except Exception:
            pass

    signup = client.post(
        "/api/auth/signup",
        json={"full_name": "Alex Rivera", "email": email, "password": "secret"},
    )
    assert signup.status_code == 200
    user = signup.json()["user"]
    assert user["email"] == email
    assert len(user["domain_credits"]) == 8
    assert user["domain_credits"]["Machine Learning"] == {"quiz": 0, "collaboration": 0, "project": 0}

    role = client.post("/api/onboarding/role", json={"email": email, "role": "beginner"})
    assert role.status_code == 200
    assert role.json()["user"]["role"] == "beginner"

    domains = client.post(
        "/api/onboarding/domains",
        json={"email": email, "domains": ["Web Development"]},
    )
    assert domains.status_code == 200
    assert domains.json()["user"]["domains"] == ["Web Development"]

    # Award 20 hard quiz credits in Machine Learning even though only Web Development was selected
    award = client.post(
        "/api/credits/award",
        json={"email": email, "domain": "Machine Learning", "credit_type": "quiz", "amount": 20},
    )
    assert award.status_code == 200
    updated = award.json()["user"]
    assert updated["domain_credits"]["Machine Learning"]["quiz"] == 20
    assert updated["domain_credits"]["Web Development"]["quiz"] == 0
    assert updated["quiz_credits"] == 20

    # Persist per-user state and verify it survives relogin
    saved_state = {
        "latest_courses": [{"title": "FastAPI Course", "provider": "Web", "domain": "Web Development", "url": "https://example.com"}],
        "liked_courses": ["FastAPI Course"],
        "custom_checklist": [{"id": "c1", "text": "Finish RAG project", "done": True}],
        "profile_details": {"fullName": "Alex Rivera", "headline": "ML Engineer"},
        "own_projects": [{"id": "cp-1", "name": "My RAG App", "domains": ["Machine Learning"], "github": "https://github.com/alex/rag"}],
        "own_collaborations": [{"id": "c-1", "name": "Open Collab", "domain": "Web Development", "applied": True}],
        "applied_jobs": ["j1"],
        "roadmap_description": "Focus on FastAPI + RAG",
        "schedule_description": "2 hours every evening",
    }
    put_state = client.put("/api/user/state", json={"email": email, "state": saved_state})
    assert put_state.status_code == 200
    relogin = client.post("/api/auth/login", json={"email": email, "password": "secret"})
    assert relogin.status_code == 200
    relogin_state = relogin.json()["user"]["user_state"]
    assert relogin_state["liked_courses"] == ["FastAPI Course"]
    assert relogin_state["profile_details"]["headline"] == "ML Engineer"
    assert relogin_state["own_projects"][0]["name"] == "My RAG App"
    assert relogin_state["own_collaborations"][0]["name"] == "Open Collab"
    assert relogin_state["applied_jobs"] == ["j1"]
    assert relogin_state["roadmap_description"] == "Focus on FastAPI + RAG"
    assert relogin_state["schedule_description"] == "2 hours every evening"

    if sb is not None:
        try:
            sb.table("profiles").delete().eq("email", email).execute()
        except Exception:
            pass


def test_ai_key2_endpoints_and_quiz_difficulty_credits():
    for diff, expected_pts in [("easy", 5), ("moderate", 10), ("hard", 20)]:
        res = client.post(
            "/api/ai/quiz",
            json={"domain": "Machine Learning", "language": "Python", "topic": "DSA", "difficulty": diff},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["credits"] == expected_pts
        assert data["difficulty"] == diff
        assert len(data["options"]) >= 2

    rm = client.post("/api/ai/roadmap", json={"domains": ["Machine Learning"]})
    assert rm.status_code == 200
    assert len(rm.json()["paths"]) >= 1

    sc = client.post("/api/ai/schedule", json={"topics": ["NumPy"], "hours": 10, "domains": ["Machine Learning"]})
    assert sc.status_code == 200
    assert len(sc.json()["blocks"]) >= 1

    cr = client.post("/api/ai/courses", json={"domains": ["Machine Learning"], "query": "ML"})
    assert cr.status_code == 200
    assert len(cr.json()["courses"]) >= 1

    jb = client.post("/api/ai/jobs", json={"domains": ["Machine Learning"], "role": "beginner", "query": ""})
    assert jb.status_code == 200
    assert len(jb.json()["jobs"]) >= 1


def test_rag_query_and_per_user_embedding_isolation():
    p1 = client.post(
        "/api/rag/profile",
        json={
            "user_email": "alice.test@example.com",
            "full_name": "Alice Smith",
            "headline": "PyTorch Researcher",
            "role": "veteran",
            "domains": ["Machine Learning"],
        },
    )
    assert p1.status_code == 200
    assert p1.json()["status"] == "embedded"
    assert "openai/" not in (p1.json().get("embed_model") or "")

    q_alice = client.post(
        "/api/rag/query",
        json={"query": "Alice Smith PyTorch", "user_email": "alice.test@example.com"},
    )
    assert q_alice.status_code == 200
    assert "answer" in q_alice.json()
    alice_emails = {s.get("user_email") for s in q_alice.json()["sources"]}
    assert "bob@example.com" not in alice_emails

    sb = get_supabase()
    if sb is not None:
        try:
            sb.table("user_embeddings").delete().eq("user_email", "alice.test@example.com").execute()
        except Exception:
            pass
