"""
PDF Processing Service
──────────────────────
Extracts text from uploaded insurance policy PDFs.
Strategy: try pdfplumber first (better for tables/forms),
fall back to PyPDF2 if pdfplumber fails.
"""

import logging
from pathlib import Path

import pdfplumber
from PyPDF2 import PdfReader

logger = logging.getLogger(__name__)


class PDFProcessor:
    """Handles all PDF text extraction logic."""

    @staticmethod
    def extract_text(file_path: str) -> dict:
        """
        Extract text from a PDF file.

        Returns:
            dict with keys:
                - text: full extracted text
                - page_count: number of pages
                - method: which library succeeded
        """
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"PDF file not found: {file_path}")
        if not path.suffix.lower() == ".pdf":
            raise ValueError(f"Not a PDF file: {file_path}")

        # Attempt 1: pdfplumber (better for structured/tabular PDFs)
        try:
            text, page_count = PDFProcessor._extract_with_pdfplumber(file_path)
            if text and len(text.strip()) > 50:
                logger.info("Successfully extracted text with pdfplumber (%d pages)", page_count)
                return {"text": text, "page_count": page_count, "method": "pdfplumber"}
        except Exception as e:
            logger.warning("pdfplumber extraction failed: %s", e)

        # Attempt 2: PyPDF2 (fallback)
        try:
            text, page_count = PDFProcessor._extract_with_pypdf2(file_path)
            if text and len(text.strip()) > 50:
                logger.info("Successfully extracted text with PyPDF2 (%d pages)", page_count)
                return {"text": text, "page_count": page_count, "method": "PyPDF2"}
        except Exception as e:
            logger.warning("PyPDF2 extraction failed: %s", e)

        raise RuntimeError(
            f"Failed to extract text from {path.name}. "
            "The PDF may be scanned/image-based (OCR not supported) or corrupted."
        )

    # ── Private helpers ───────────────────────────────────────

    @staticmethod
    def _extract_with_pdfplumber(file_path: str) -> tuple[str, int]:
        """Use pdfplumber which handles tables and multi-column layouts well."""
        pages_text: list[str] = []
        with pdfplumber.open(file_path) as pdf:
            page_count = len(pdf.pages)
            for i, page in enumerate(pdf.pages):
                text = page.extract_text()
                if text:
                    pages_text.append(f"--- Page {i + 1} ---\n{text}")
        return "\n\n".join(pages_text), page_count

    @staticmethod
    def _extract_with_pypdf2(file_path: str) -> tuple[str, int]:
        """Use PyPDF2 as a simpler fallback."""
        reader = PdfReader(file_path)
        page_count = len(reader.pages)
        pages_text: list[str] = []
        for i, page in enumerate(reader.pages):
            text = page.extract_text()
            if text:
                pages_text.append(f"--- Page {i + 1} ---\n{text}")
        return "\n\n".join(pages_text), page_count

    @staticmethod
    def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list[str]:
        """
        Split text into overlapping chunks for embedding.

        Args:
            text: Full document text
            chunk_size: Number of words per chunk
            overlap: Number of overlapping words between consecutive chunks

        Returns:
            List of text chunks
        """
        words = text.split()
        if len(words) <= chunk_size:
            return [text]

        chunks: list[str] = []
        start = 0
        while start < len(words):
            end = start + chunk_size
            chunk = " ".join(words[start:end])
            chunks.append(chunk)
            # Move forward by (chunk_size - overlap) words
            start += chunk_size - overlap

        logger.info("Split text into %d chunks (size=%d, overlap=%d)", len(chunks), chunk_size, overlap)
        return chunks

    @staticmethod
    def validate_pdf(file_path: str) -> bool:
        """Quick validation that a file is a readable PDF."""
        try:
            reader = PdfReader(file_path)
            return len(reader.pages) > 0
        except Exception:
            return False
