"""
SQLAlchemy ORM models for the Insurance Policy Reader.
"""

import uuid
from datetime import datetime

from sqlalchemy import Column, String, Text, DateTime, JSON, Enum as SAEnum
from sqlalchemy.dialects.postgresql import UUID
import enum

from app.database import Base


class ProcessingStatus(str, enum.Enum):
    """Tracks the lifecycle of a policy document through the pipeline."""
    PENDING = "pending"
    EXTRACTING_TEXT = "extracting_text"
    CLASSIFYING = "classifying"
    EXTRACTING_DATA = "extracting_data"
    GENERATING_SUMMARY = "generating_summary"
    CREATING_EMBEDDINGS = "creating_embeddings"
    COMPLETED = "completed"
    FAILED = "failed"


class Policy(Base):
    """
    Represents an uploaded insurance policy document.
    Stores both raw extraction results and AI-generated analysis.
    """
    __tablename__ = "policies"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(String(50), nullable=True)

    # Processing state
    processing_status = Column(
        SAEnum(ProcessingStatus, name="processing_status_enum"),
        default=ProcessingStatus.PENDING,
        nullable=False,
    )
    error_message = Column(Text, nullable=True)

    # AI classification
    policy_type = Column(String(100), nullable=True)  # e.g. "Health", "Auto", "Home"

    # Extracted content
    raw_text = Column(Text, nullable=True)
    page_count = Column(String(10), nullable=True)

    # AI-generated structured data (JSON)
    structured_data = Column(JSON, nullable=True)

    # Plain-English summary produced by Groq
    plain_english_summary = Column(Text, nullable=True)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    def __repr__(self) -> str:
        return f"<Policy {self.filename} ({self.processing_status})>"
