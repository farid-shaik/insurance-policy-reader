"""
Insurance Policy Reader — FastAPI Application Entry Point
══════════════════════════════════════════════════════════

A free, open-source tool that uses AI to read insurance policies
and explain them in plain English.

Tech: FastAPI + PostgreSQL + Groq (Llama 3.1) + ChromaDB + sentence-transformers
"""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.api.policies import router as policies_router

# ── Logging ───────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s │ %(name)-30s │ %(levelname)-7s │ %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger(__name__)

# ── App ───────────────────────────────────────────────────
app = FastAPI(
    title="Insurance Policy Reader",
    description="Upload insurance policy PDFs and get AI-powered analysis in plain English.",
    version="1.0.0",
)

# ── CORS (allow Next.js frontend) ────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────
app.include_router(policies_router)


# ── Startup ───────────────────────────────────────────────
@app.on_event("startup")
async def startup_event():
    """Initialize database tables and ensure directories exist."""
    logger.info("Starting Insurance Policy Reader API...")
    settings.ensure_dirs()
    init_db()
    logger.info("Database tables initialized")
    logger.info("Upload directory: %s", settings.UPLOAD_DIR)
    logger.info("ChromaDB directory: %s", settings.CHROMA_PERSIST_DIR)
    logger.info("Ready to process policies!")


# ── Health check ──────────────────────────────────────────
@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "Insurance Policy Reader API",
        "version": "1.0.0",
    }
