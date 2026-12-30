"""PlacementPro FastAPI application entrypoint."""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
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
