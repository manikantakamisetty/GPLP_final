"""Auth, onboarding, and per-domain credits endpoints backed by Supabase."""

import hashlib
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from app.db import IN_MEMORY_USERS, get_supabase
from app.services.user_context import IN_MEMORY_USER_STATES

router = APIRouter(prefix="/api", tags=["auth"])

ALL_DOMAINS = [
    "Web Development",
    "Machine Learning",
    "Data Science",
    "Cloud & DevOps",
    "Cybersecurity",
    "Mobile Development",
    "UI/UX Design",
    "Embedded Systems",
]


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


class AwardCreditRequest(BaseModel):
    email: EmailStr
    domain: str
    credit_type: str  # "quiz" | "collaboration" | "project"
    amount: int


class UserStateRequest(BaseModel):
    email: EmailStr
    state: dict


def _hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()


def _ensure_all_domain_credits(existing: dict | None = None) -> dict[str, dict[str, int]]:
    """Ensure every domain has an isolated quiz/collaboration/project credit record."""
    source = existing or {}
    result: dict[str, dict[str, int]] = {}
    for domain in ALL_DOMAINS:
        entry = source.get(domain, {})
        result[domain] = {
            "quiz": int(entry.get("quiz", 0)),
            "collaboration": int(entry.get("collaboration", 0)),
            "project": int(entry.get("project", 0)),
        }
    return result


def _recompute_totals(domain_credits: dict[str, dict[str, int]]) -> dict[str, int]:
    quiz = sum(v.get("quiz", 0) for v in domain_credits.values())
    collab = sum(v.get("collaboration", 0) for v in domain_credits.values())
    project = sum(v.get("project", 0) for v in domain_credits.values())
    return {
        "quiz_credits": quiz,
        "collaboration_credits": collab,
        "project_credits": project,
        "credits": quiz + collab + project,
    }


def _public_user(user: dict) -> dict:
    dc = _ensure_all_domain_credits(user.get("domain_credits"))
    totals = _recompute_totals(dc)
    return {
        "email": user["email"],
        "full_name": user["full_name"],
        "role": user.get("role"),
        "domains": user.get("domains", []),
        "credits": totals["credits"],
        "project_credits": totals["project_credits"],
        "collaboration_credits": totals["collaboration_credits"],
        "quiz_credits": totals["quiz_credits"],
        "domain_credits": dc,
        "user_state": user.get("user_state") or IN_MEMORY_USER_STATES.get(user["email"], {}),
    }


@router.post("/auth/signup")
def signup(payload: SignUpRequest):
    supabase = get_supabase()
    pw_hash = _hash_pw(payload.password)
    initial_dc = _ensure_all_domain_credits()

    if supabase is not None:
        try:
            existing = supabase.table("profiles").select("*").eq("email", payload.email).execute()
            if existing.data:
                raise HTTPException(status_code=400, detail="Email already registered")

            auth_user_id = None
            try:
                auth_res = supabase.auth.sign_up({
                    "email": payload.email,
                    "password": payload.password,
                    "options": {"data": {"full_name": payload.full_name}},
                })
                if getattr(auth_res, "user", None) is not None:
                    auth_user_id = auth_res.user.id
            except Exception as auth_exc:
                msg = str(auth_exc).lower()
                if "already registered" in msg or "already exists" in msg:
                    raise HTTPException(status_code=400, detail="Email already registered")
                if "getaddrinfo" in msg or "connect" in msg:
                    raise auth_exc

            row_payload = {
                "email": payload.email,
                "full_name": payload.full_name,
                "password_hash": pw_hash,
                "domains": [],
                "credits": 0,
                "project_credits": 0,
                "collaboration_credits": 0,
                "quiz_credits": 0,
                "domain_credits": initial_dc,
            }
            if auth_user_id:
                row_payload["id"] = auth_user_id
            try:
                res = supabase.table("profiles").insert({**row_payload, "user_state": {}}).execute()
            except Exception:
                res = supabase.table("profiles").insert(row_payload).execute()
            return {"user": _public_user(res.data[0])}
        except HTTPException:
            raise
        except Exception:
            pass

    if payload.email in IN_MEMORY_USERS:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = {
        "email": payload.email,
        "full_name": payload.full_name,
        "password_hash": pw_hash,
        "role": None,
        "domains": [],
        "credits": 0,
        "project_credits": 0,
        "collaboration_credits": 0,
        "quiz_credits": 0,
        "domain_credits": initial_dc,
        "user_state": {},
    }
    IN_MEMORY_USERS[payload.email] = user
    return {"user": _public_user(user)}


@router.post("/auth/login")
def login(payload: LoginRequest):
    supabase = get_supabase()
    pw_hash = _hash_pw(payload.password)
    if supabase is not None:
        try:
            auth_ok = False
            auth_user = None
            try:
                auth_res = supabase.auth.sign_in_with_password({
                    "email": payload.email,
                    "password": payload.password,
                })
                if getattr(auth_res, "user", None) is not None:
                    auth_ok = True
                    auth_user = auth_res.user
            except Exception as auth_exc:
                msg = str(auth_exc).lower()
                if "getaddrinfo" in msg or "connect" in msg:
                    raise auth_exc
                # Note: if email confirmation is pending in Supabase Auth, fall back to profile hash check below

            res = supabase.table("profiles").select("*").eq("email", payload.email).execute()
            if res.data:
                if auth_ok or res.data[0]["password_hash"] == pw_hash:
                    return {"user": _public_user(res.data[0])}
                raise HTTPException(status_code=401, detail="Invalid email or password")

            if auth_ok and auth_user is not None:
                meta = getattr(auth_user, "user_metadata", None) or {}
                created = supabase.table("profiles").insert({
                    "id": auth_user.id,
                    "email": payload.email,
                    "full_name": meta.get("full_name") or payload.email.split("@")[0],
                    "password_hash": pw_hash,
                    "domains": [],
                    "credits": 0,
                    "project_credits": 0,
                    "collaboration_credits": 0,
                    "quiz_credits": 0,
                    "domain_credits": _ensure_all_domain_credits(),
                }).execute()
                return {"user": _public_user(created.data[0])}

            raise HTTPException(status_code=401, detail="Invalid email or password")
        except HTTPException:
            raise
        except Exception:
            pass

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
        try:
            res = supabase.table("profiles").update({"role": payload.role}).eq("email", payload.email).execute()
            if not res.data:
                raise HTTPException(status_code=404, detail="User not found")
            return {"user": _public_user(res.data[0])}
        except HTTPException:
            raise
        except Exception:
            pass

    user = IN_MEMORY_USERS.get(payload.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["role"] = payload.role
    return {"user": _public_user(user)}


@router.post("/onboarding/domains")
def set_domains(payload: DomainsRequest):
    supabase = get_supabase()
    if supabase is not None:
        try:
            res = supabase.table("profiles").update({"domains": payload.domains}).eq("email", payload.email).execute()
            if not res.data:
                raise HTTPException(status_code=404, detail="User not found")
            return {"user": _public_user(res.data[0])}
        except HTTPException:
            raise
        except Exception:
            pass

    user = IN_MEMORY_USERS.get(payload.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["domains"] = payload.domains
    return {"user": _public_user(user)}


@router.post("/credits/award")
def award_credits(payload: AwardCreditRequest):
    """Award domain-specific quiz, collaboration, or project credits to a user."""
    if payload.credit_type not in ("quiz", "collaboration", "project"):
        raise HTTPException(status_code=400, detail="credit_type must be quiz, collaboration, or project")
    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="amount must be positive")

    domain_key = payload.domain if payload.domain in ALL_DOMAINS else ALL_DOMAINS[0]
    supabase = get_supabase()

    if supabase is not None:
        try:
            existing = supabase.table("profiles").select("*").eq("email", payload.email).execute()
            if existing.data:
                row = existing.data[0]
                dc = _ensure_all_domain_credits(row.get("domain_credits"))
                dc[domain_key][payload.credit_type] += payload.amount
                totals = _recompute_totals(dc)
                upd = supabase.table("profiles").update({
                    "domain_credits": dc,
                    **totals,
                }).eq("email", payload.email).execute()
                if upd.data:
                    return {"user": _public_user(upd.data[0])}
        except HTTPException:
            raise
        except Exception:
            pass

    user = IN_MEMORY_USERS.get(payload.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    dc = _ensure_all_domain_credits(user.get("domain_credits"))
    dc[domain_key][payload.credit_type] += payload.amount
    totals = _recompute_totals(dc)
    user["domain_credits"] = dc
    user.update(totals)
    return {"user": _public_user(user)}


@router.get("/user/state")
def get_user_state(email: EmailStr):
    """Fetch a user's persisted UI, AI-generated, and interaction state."""
    email_str = str(email)
    supabase = get_supabase()
    if supabase is not None:
        try:
            res = supabase.table("profiles").select("user_state").eq("email", email_str).execute()
            if res.data and res.data[0].get("user_state") is not None:
                return {"state": res.data[0]["user_state"]}
        except Exception:
            pass
    if email_str in IN_MEMORY_USER_STATES:
        return {"state": IN_MEMORY_USER_STATES[email_str]}
    user = IN_MEMORY_USERS.get(email_str)
    if not user:
        return {"state": {}}
    return {"state": user.get("user_state") or {}}


@router.put("/user/state")
def save_user_state(payload: UserStateRequest):
    """Persist a user's latest AI content, checklists, likes, requests, and profile details."""
    IN_MEMORY_USER_STATES[payload.email] = payload.state
    supabase = get_supabase()
    if supabase is not None:
        try:
            upd = supabase.table("profiles").update({"user_state": payload.state}).eq("email", payload.email).execute()
            if upd.data:
                return {"user": _public_user(upd.data[0]), "state": upd.data[0].get("user_state") or {}}
        except Exception:
            try:
                existing = supabase.table("profiles").select("*").eq("email", payload.email).execute()
                if existing.data:
                    return {"user": _public_user(existing.data[0]), "state": payload.state}
            except Exception:
                pass
    user = IN_MEMORY_USERS.get(payload.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["user_state"] = payload.state
    return {"user": _public_user(user), "state": payload.state}
