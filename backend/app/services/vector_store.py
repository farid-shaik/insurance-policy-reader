"""
Vector Store Service
────────────────────
Uses ChromaDB (local, free) to store and search policy text chunks
by their semantic embeddings.

Each policy's chunks are stored with metadata so we can filter by policy_id.
"""

import logging
from uuid import UUID

import chromadb
from chromadb.config import Settings as ChromaSettings

from app.config import settings
from app.services.embeddings_service import EmbeddingsService

logger = logging.getLogger(__name__)


class VectorStore:
    """Manages ChromaDB collection for policy document chunks."""

    _instance: "VectorStore | None" = None
    _client: chromadb.ClientAPI | None = None
    _collection = None

    def __new__(cls) -> "VectorStore":
        """Singleton: one ChromaDB client per process."""
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def _get_collection(self):
        """Lazy-initialize ChromaDB client and collection."""
        if self._collection is None:
            logger.info("Initializing ChromaDB at %s", settings.CHROMA_PERSIST_DIR)
            self._client = chromadb.PersistentClient(
                path=settings.CHROMA_PERSIST_DIR,
                settings=ChromaSettings(anonymized_telemetry=False),
            )
            self._collection = self._client.get_or_create_collection(
                name=settings.CHROMA_COLLECTION_NAME,
                metadata={"hnsw:space": "cosine"},  # cosine similarity
            )
            logger.info("ChromaDB collection '%s' ready", settings.CHROMA_COLLECTION_NAME)
        return self._collection

    def add_chunks(self, policy_id: UUID, chunks: list[str]) -> int:
        """
        Embed and store text chunks for a policy.

        Args:
            policy_id: UUID of the policy document
            chunks: List of text chunks to embed and store

        Returns:
            Number of chunks stored
        """
        if not chunks:
            return 0

        collection = self._get_collection()
        embeddings_svc = EmbeddingsService()

        # Generate embeddings for all chunks
        embeddings = embeddings_svc.embed_texts(chunks)

        # Build IDs and metadata for each chunk
        ids = [f"{policy_id}_chunk_{i}" for i in range(len(chunks))]
        metadatas = [
            {"policy_id": str(policy_id), "chunk_index": i}
            for i in range(len(chunks))
        ]

        # Upsert into ChromaDB
        collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadatas,
        )

        logger.info("Stored %d chunks for policy %s", len(chunks), policy_id)
        return len(chunks)

    def search(self, query: str, policy_id: UUID | None = None,
               n_results: int = 5) -> list[dict]:
        """
        Search for the most relevant chunks matching a query.

        Args:
            query: Natural language question/query
            policy_id: Optional – restrict search to a specific policy
            n_results: Number of results to return

        Returns:
            List of dicts with keys: text, policy_id, chunk_index, distance
        """
        collection = self._get_collection()
        embeddings_svc = EmbeddingsService()

        # Embed the query
        query_embedding = embeddings_svc.embed_text(query)

        # Build optional where-filter
        where_filter = None
        if policy_id:
            where_filter = {"policy_id": str(policy_id)}

        # Query ChromaDB
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            where=where_filter,
            include=["documents", "metadatas", "distances"],
        )

        # Flatten results into a clean list
        items = []
        if results and results["documents"]:
            for doc, meta, dist in zip(
                results["documents"][0],
                results["metadatas"][0],
                results["distances"][0],
            ):
                items.append({
                    "text": doc,
                    "policy_id": meta.get("policy_id"),
                    "chunk_index": meta.get("chunk_index"),
                    "distance": dist,
                })

        logger.info("Vector search returned %d results for query: %s...", len(items), query[:60])
        return items

    def delete_policy_chunks(self, policy_id: UUID) -> None:
        """Remove all chunks belonging to a specific policy."""
        collection = self._get_collection()
        try:
            # Get all chunk IDs for this policy
            existing = collection.get(
                where={"policy_id": str(policy_id)},
                include=[],
            )
            if existing and existing["ids"]:
                collection.delete(ids=existing["ids"])
                logger.info("Deleted %d chunks for policy %s", len(existing["ids"]), policy_id)
        except Exception as e:
            logger.warning("Error deleting chunks for policy %s: %s", policy_id, e)
