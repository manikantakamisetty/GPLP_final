from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_auth_and_onboarding_flow():
    signup = client.post(
        "/api/auth/signup",
        json={"full_name": "Alex Rivera", "email": "alex@example.com", "password": "secret"},
    )
    assert signup.status_code == 200
    assert signup.json()["user"]["email"] == "alex@example.com"

    role = client.post("/api/onboarding/role", json={"email": "alex@example.com", "role": "beginner"})
    assert role.status_code == 200
    assert role.json()["user"]["role"] == "beginner"

    domains = client.post(
        "/api/onboarding/domains",
        json={"email": "alex@example.com", "domains": ["Web Development", "Machine Learning"]},
    )
    assert domains.status_code == 200
    assert "Web Development" in domains.json()["user"]["domains"]


def test_rag_query():
    res = client.post(
        "/api/rag/query",
        json={"query": "roadmap for web development", "role": "beginner", "domains": ["Web Development"]},
    )
    assert res.status_code == 200
    data = res.json()
    assert "answer" in data
    assert len(data["sources"]) >= 1
