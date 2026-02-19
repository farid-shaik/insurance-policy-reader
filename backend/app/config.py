"""
Application configuration loaded from environment variables.
Uses pydantic-settings for validation and type coercion.
"""

from pathlib import Path
from pydantic_settings import BaseSettings

# Resolve the .env path relative to this file (backend/.env)
_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    # ── Database ──────────────────────────────────────────────
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/insurance_reader"

    # ── Groq API (FREE tier) ─────────────────────────────────
    GROQ_API_KEY: str = "your_groq_api_key_here"
    GROQ_MODEL_LARGE: str = "llama-3.3-70b-versatile"  # Complex analysis (higher TPM limit)
    GROQ_MODEL_SMALL: str = "llama-3.1-8b-instant"      # Fast simple tasks

    # ── File uploads ─────────────────────────────────────────
    UPLOAD_DIR: str = "./uploads"
    MAX_FILE_SIZE_MB: int = 10

    # ── ChromaDB ─────────────────────────────────────────────
    CHROMA_PERSIST_DIR: str = "./data/chroma"
    CHROMA_COLLECTION_NAME: str = "policy_chunks"

    # ── Embeddings ───────────────────────────────────────────
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"

    # ── Chunking settings ────────────────────────────────────
    CHUNK_SIZE: int = 500       # words per chunk
    CHUNK_OVERLAP: int = 50     # overlap in words between consecutive chunks

    # ── CORS ─────────────────────────────────────────────────
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    model_config = {
        "env_file": str(_ENV_FILE),
        "env_file_encoding": "utf-8",
    }

    def ensure_dirs(self) -> None:
        """Create required directories if they don't exist."""
        Path(self.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
        Path(self.CHROMA_PERSIST_DIR).mkdir(parents=True, exist_ok=True)


# Singleton – import this everywhere
settings = Settings()
