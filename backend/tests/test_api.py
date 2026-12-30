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


def test_strict_user_a_vs_user_b_ai_and_mcp_isolation():
    from app.mcp_server import get_user_career_context

    user_a = "user.a.iso@example.com"
    user_b = "user.b.iso@example.com"
    sb = get_supabase()
    if sb is not None:
        try:
            sb.table("profiles").delete().in_("email", [user_a, user_b]).execute()
        except Exception:
            pass

    client.post("/api/auth/signup", json={"full_name": "User Alpha", "email": user_a, "password": "pwA"})
    client.post("/api/auth/signup", json={"full_name": "User Beta", "email": user_b, "password": "pwB"})

    state_a = {
        "profile_details": {"fullName": "User Alpha", "headline": "Alpha Quantum ML Engineer", "location": "Hyderabad"},
        "roadmap_description": "Alpha Roadmap Goal",
        "latest_roadmap": [{"id": "p1", "title": "Alpha ML Path"}],
        "schedule_description": "Alpha Evening Schedule",
        "latest_schedule": [{"day": "Mon", "topic": "Alpha PyTorch", "hours": "4 hrs"}],
        "schedule_checklist": [{"id": "sc1", "text": "Alpha Sched Task", "meta": "Mon", "done": False}],
        "custom_checklist": [{"id": "cc1", "text": "Alpha Custom Task", "done": True}],
        "liked_course_items": [{"title": "Alpha Liked Course", "provider": "Coursera", "domain": "ML", "url": "https://a.test"}],
        "applied_courses": [{"title": "Alpha Applied Course", "provider": "edX", "domain": "ML", "url": "https://a2.test"}],
        "latest_courses": [{"title": "Alpha Available Course", "provider": "fast.ai", "domain": "ML", "url": "https://a3.test"}],
        "liked_opening_items": [{"id": "ja1", "title": "Alpha Liked Job"}],
        "applied_jobs": ["Alpha Applied Job"],
        "latest_jobs": [{"id": "ja2", "title": "Alpha Available Opening"}],
        "pending_requests": [{"id": "pa1", "contributor": "DevX", "project": "AlphaProj", "message": "PR1", "domains": ["ML"], "awarded": 0}],
        "accepted_requests": [{"id": "aa1", "contributor": "DevY", "project": "AlphaProj", "message": "PR2", "domains": ["ML"], "awarded": 8}],
        "posted_requests": [{"id": "po1", "projectName": "AlphaPostedCollab", "fullName": "User Alpha", "email": user_a, "note": "Help"}],
        "completed_questions": [{"question": "Alpha Completed Q", "domain": "ML", "topic": "DSA", "difficulty": "hard", "correct": True, "credits_earned": 20}],
        "liked_question_items": [{"question": "Alpha Liked Q"}],
        "own_projects": [{"id": "op1", "name": "Alpha Posted Project"}],
        "liked_projects": ["Alpha Liked Project"],
        "awarded_projects": [{"id": "ap1", "name": "Alpha Awarded Project", "projectCredits": 25}],
    }
    state_b = {
        "profile_details": {"fullName": "User Beta", "headline": "Beta Secret Rust Engineer"},
        "own_projects": [{"id": "opb1", "name": "Beta Top Secret Project"}],
    }

    assert client.put("/api/user/state", json={"email": user_a, "state": state_a}).status_code == 200
    assert client.put("/api/user/state", json={"email": user_b, "state": state_b}).status_code == 200

    ctx_a = get_user_career_context(user_a)
    assert ctx_a["profile"]["headline"] == "Alpha Quantum ML Engineer"
    assert ctx_a["applied_courses"][0]["title"] == "Alpha Applied Course"
    assert ctx_a["posted_requests"][0]["projectName"] == "AlphaPostedCollab"
    assert ctx_a["completed_questions"][0]["question"] == "Alpha Completed Q"
    assert ctx_a["posted_projects"][0]["name"] == "Alpha Posted Project"
    assert "Beta Top Secret Project" not in str(ctx_a)

    rag_a = client.post("/api/rag/query", json={"query": "What is my headline, applied course, and posted project?", "user_email": user_a})
    assert rag_a.status_code == 200
    ans_a = rag_a.json()["answer"]
    assert "Beta Top Secret Project" not in ans_a
    assert "Beta Secret Rust Engineer" not in ans_a

    if sb is not None:
        try:
            sb.table("profiles").delete().in_("email", [user_a, user_b]).execute()
            sb.table("user_embeddings").delete().in_("user_email", [user_a, user_b]).execute()
        except Exception:
            pass


def test_mcp_generate_domain_quiz_tool():
    import asyncio
    from app.mcp_server import generate_domain_quiz, mcp

    tool_names = [t.name for t in asyncio.run(mcp.list_tools())]
    assert "generate_domain_quiz" in tool_names

    quiz = generate_domain_quiz(
        domain="Web Development",
        language="Python",
        topic="DSA",
        difficulty="moderate",
    )
    assert isinstance(quiz.get("question"), str) and len(quiz["question"]) > 0
    assert isinstance(quiz.get("options"), list) and len(quiz["options"]) >= 2
    assert isinstance(quiz.get("correct_index"), int)
    assert quiz["difficulty"] == "moderate"
    assert quiz["credits"] == 10
