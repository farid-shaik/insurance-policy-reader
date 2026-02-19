"""
Embeddings Service
──────────────────
Generates vector embeddings using sentence-transformers (runs locally, 100% free).
Model: all-MiniLM-L6-v2 — fast, small (80MB), good quality for semantic search.
"""

import logging

from sentence_transformers import SentenceTransformer

from app.config import settings

logger = logging.getLogger(__name__)


class EmbeddingsService:
    """Manages the local embedding model and generates vectors."""

    _instance: "EmbeddingsService | None" = None
    _model: SentenceTransformer | None = None

    def __new__(cls) -> "EmbeddingsService":
        """Singleton: only load the model once (it's ~80MB)."""
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def _load_model(self) -> SentenceTransformer:
        """Lazy-load the model on first use."""
        if self._model is None:
            logger.info("Loading embedding model: %s", settings.EMBEDDING_MODEL)
            self._model = SentenceTransformer(settings.EMBEDDING_MODEL)
            logger.info("Embedding model loaded successfully")
        return self._model

    def embed_text(self, text: str) -> list[float]:
        """Generate an embedding vector for a single piece of text."""
        model = self._load_model()
        embedding = model.encode(text, show_progress_bar=False)
        return embedding.tolist()

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings for multiple texts in a batch (more efficient)."""
        model = self._load_model()
        embeddings = model.encode(texts, show_progress_bar=False, batch_size=32)
        return embeddings.tolist()
