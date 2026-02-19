"""
Pydantic schemas for request/response validation.
Keeps API contracts separate from database models.
"""

from datetime import datetime
from typing import Optional, Any
from uuid import UUID

from pydantic import BaseModel, Field


# ── Policy Responses ─────────────────────────────────────────

class PolicyBase(BaseModel):
    filename: str
    policy_type: Optional[str] = None
    processing_status: str
    file_size: Optional[str] = None
    page_count: Optional[str] = None

class PolicyListItem(PolicyBase):
    """Lightweight view for the dashboard list."""
    id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PolicyDetail(PolicyBase):
    """Full detail view including AI analysis."""
    id: UUID
    raw_text: Optional[str] = None
    structured_data: Optional[dict[str, Any]] = None
    plain_english_summary: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Upload Response ──────────────────────────────────────────

class UploadResponse(BaseModel):
    id: UUID
    filename: str
    processing_status: str
    message: str


# ── Ask / Q&A ────────────────────────────────────────────────

class AskRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=1000)

class AskResponse(BaseModel):
    question: str
    answer: str
    sources: list[str] = []   # chunk excerpts used as context


# ── Generic ──────────────────────────────────────────────────

class StatusResponse(BaseModel):
    status: str
    message: str
