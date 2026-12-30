"""PlacementPro FastAPI application entrypoint."""

import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.db import get_supabase
from app.routers import ai, auth, dashboard, rag
from app.mcp_server import mcp

app = FastAPI(title="PlacementPro API", version="1.0.0")

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(rag.router)
app.include_router(ai.router)

# Mount MCP SSE app at /mcp
app.mount("/mcp", mcp.sse_app())


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "PlacementPro",
        "supabase_configured": get_supabase() is not None,
        "mcp_mounted": "/mcp",
    }


def _resolve_static_dir() -> Path | None:
    """Locate built frontend assets for single-service production deployments."""
    candidates = [
        Path(os.getenv("FRONTEND_DIST_DIR", "")) if os.getenv("FRONTEND_DIST_DIR") else None,
        Path(__file__).resolve().parents[1] / "static",
        Path(__file__).resolve().parents[2] / "frontend" / "dist",
    ]
    for candidate in candidates:
        if candidate and candidate.is_dir() and (candidate / "index.html").is_file():
            return candidate
    return None


_static_dir = _resolve_static_dir()
if _static_dir is not None:
    app.mount("/", StaticFiles(directory=str(_static_dir), html=True), name="frontend")
