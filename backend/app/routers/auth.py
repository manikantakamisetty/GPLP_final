"""Auth and onboarding endpoints backed by Supabase (with local fallback)."""

import hashlib
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from app.db import IN_MEMORY_USERS, get_supabase

router = APIRouter(prefix="/api", tags=["auth"])


class SignUpRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RoleRequest(BaseModel):
    email: EmailStr
    role: str  # "beginner" | "veteran"


class DomainsRequest(BaseModel):
    email: EmailStr
    domains: list[str]


def _hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()


def _public_user(user: dict) -> dict:
    return {
        "email": user["email"],
        "full_name": user["full_name"],
        "role": user.get("role"),
        "domains": user.get("domains", []),
        "credits": user.get("credits", 0),
        "project_credits": user.get("project_credits", 0),
        "collaboration_credits": user.get("collaboration_credits", 0),
        "quiz_credits": user.get("quiz_credits", 0),
        "domain_credits": user.get("domain_credits", {}),
    }


@router.post("/auth/signup")
def signup(payload: SignUpRequest):
    supabase = get_supabase()
    pw_hash = _hash_pw(payload.password)
    if supabase is not None:
        existing = supabase.table("profiles").select("*").eq("email", payload.email).execute()
        if existing.data:
            raise HTTPException(status_code=400, detail="Email already registered")
        res = supabase.table("profiles").insert({
            "email": payload.email,
            "full_name": payload.full_name,
            "password_hash": pw_hash,
            "domains": [],
            "credits": 64,
            "project_credits": 24,
            "collaboration_credits": 20,
            "quiz_credits": 20,
            "domain_credits": {
                "Machine Learning": {"project": 24, "collaboration": 10, "quiz": 10},
                "Web Development": {"project": 0, "collaboration": 10, "quiz": 10},
            },
        }).execute()
        return {"user": _public_user(res.data[0])}

    if payload.email in IN_MEMORY_USERS:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = {
        "email": payload.email,
        "full_name": payload.full_name,
        "password_hash": pw_hash,
        "role": None,
        "domains": [],
        "credits": 64,
        "project_credits": 24,
        "collaboration_credits": 20,
        "quiz_credits": 20,
        "domain_credits": {
            "Machine Learning": {"project": 24, "collaboration": 10, "quiz": 10},
            "Web Development": {"project": 0, "collaboration": 10, "quiz": 10},
        },
    }
    IN_MEMORY_USERS[payload.email] = user
    return {"user": _public_user(user)}


@router.post("/auth/login")
def login(payload: LoginRequest):
    supabase = get_supabase()
    pw_hash = _hash_pw(payload.password)
    if supabase is not None:
        res = supabase.table("profiles").select("*").eq("email", payload.email).execute()
        if not res.data or res.data[0]["password_hash"] != pw_hash:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        return {"user": _public_user(res.data[0])}

    user = IN_MEMORY_USERS.get(payload.email)
    if not user or user["password_hash"] != pw_hash:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return {"user": _public_user(user)}


@router.post("/onboarding/role")
def set_role(payload: RoleRequest):
    if payload.role not in ("beginner", "veteran"):
        raise HTTPException(status_code=400, detail="Role must be 'beginner' or 'veteran'")
    supabase = get_supabase()
    if supabase is not None:
        res = supabase.table("profiles").update({"role": payload.role}).eq("email", payload.email).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="User not found")
        return {"user": _public_user(res.data[0])}

    user = IN_MEMORY_USERS.get(payload.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["role"] = payload.role
    return {"user": _public_user(user)}


@router.post("/onboarding/domains")
def set_domains(payload: DomainsRequest):
    supabase = get_supabase()
    if supabase is not None:
        res = supabase.table("profiles").update({"domains": payload.domains}).eq("email", payload.email).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="User not found")
        return {"user": _public_user(res.data[0])}

    user = IN_MEMORY_USERS.get(payload.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["domains"] = payload.domains
    return {"user": _public_user(user)}
