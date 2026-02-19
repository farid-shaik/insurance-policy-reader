"""
Policy API Endpoints
────────────────────
CRUD operations + upload + AI question answering for insurance policies.
"""

import logging
import os
import shutil
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Policy, ProcessingStatus
from app.schemas import (
    PolicyListItem,
    PolicyDetail,
    UploadResponse,
    AskRequest,
    AskResponse,
    StatusResponse,
)
from app.services.pdf_processor import PDFProcessor
from app.services.groq_service import GroqService
from app.services.vector_store import VectorStore

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/policies", tags=["policies"])


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# Background processing pipeline
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

def process_policy_background(policy_id: UUID, file_path: str, db_url: str):
    """
    Full processing pipeline that runs in the background after upload.
    Steps:
      1. Extract text from PDF
      2. Classify policy type
      3. Extract structured data
      4. Generate plain-English summary
      5. Chunk text and create embeddings
      6. Store chunks in vector DB
    """
    from app.database import SessionLocal

    db = SessionLocal()
    policy = db.query(Policy).filter(Policy.id == policy_id).first()

    if not policy:
        logger.error("Policy %s not found for background processing", policy_id)
        return

    try:
        # ── Step 1: Extract text ─────────────────────────────
        _update_status(db, policy, ProcessingStatus.EXTRACTING_TEXT)
        pdf = PDFProcessor()
        result = pdf.extract_text(file_path)
        policy.raw_text = result["text"]
        policy.page_count = str(result["page_count"])
        db.commit()
        logger.info("Step 1/6: Text extracted (%d pages)", result["page_count"])

        # ── Step 2: Classify policy type ─────────────────────
        _update_status(db, policy, ProcessingStatus.CLASSIFYING)
        groq = GroqService()
        policy.policy_type = groq.classify_policy(result["text"])
        db.commit()
        logger.info("Step 2/6: Classified as %s", policy.policy_type)

        # ── Step 3: Extract structured data ──────────────────
        _update_status(db, policy, ProcessingStatus.EXTRACTING_DATA)
        policy.structured_data = groq.extract_structured_data(
            result["text"], policy.policy_type
        )
        db.commit()
        logger.info("Step 3/6: Structured data extracted")

        # ── Step 4: Generate plain-English summary ───────────
        _update_status(db, policy, ProcessingStatus.GENERATING_SUMMARY)
        policy.plain_english_summary = groq.generate_summary(
            result["text"], policy.policy_type, policy.structured_data
        )
        db.commit()
        logger.info("Step 4/6: Summary generated")

        # ── Step 5 & 6: Chunk, embed, store in vector DB ────
        _update_status(db, policy, ProcessingStatus.CREATING_EMBEDDINGS)
        chunks = PDFProcessor.chunk_text(
            result["text"],
            chunk_size=settings.CHUNK_SIZE,
            overlap=settings.CHUNK_OVERLAP,
        )
        vector_store = VectorStore()
        num_stored = vector_store.add_chunks(policy_id, chunks)
        logger.info("Step 5-6/6: %d chunks embedded and stored", num_stored)

        # ── Done ─────────────────────────────────────────────
        _update_status(db, policy, ProcessingStatus.COMPLETED)
        logger.info("Policy %s processing COMPLETED", policy_id)

    except Exception as e:
        logger.exception("Policy processing failed for %s", policy_id)
        policy.processing_status = ProcessingStatus.FAILED
        policy.error_message = str(e)
        db.commit()
    finally:
        db.close()


def _update_status(db: Session, policy: Policy, status: ProcessingStatus):
    """Helper to update and commit a policy's processing status."""
    policy.processing_status = status
    db.commit()


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# API Endpoints
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@router.post("/upload", response_model=UploadResponse)
async def upload_policy(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Upload a PDF insurance policy for AI analysis.
    The file is saved and processing begins in the background.
    """
    # Validate file type
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    # Validate file size (read into memory to check)
    contents = await file.read()
    size_mb = len(contents) / (1024 * 1024)
    if size_mb > settings.MAX_FILE_SIZE_MB:
        raise HTTPException(
            status_code=400,
            detail=f"File too large ({size_mb:.1f}MB). Maximum is {settings.MAX_FILE_SIZE_MB}MB",
        )

    # Save file to disk
    settings.ensure_dirs()
    import uuid as _uuid
    safe_filename = f"{_uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)
    with open(file_path, "wb") as f:
        f.write(contents)

    # Validate it's a real PDF
    if not PDFProcessor.validate_pdf(file_path):
        os.remove(file_path)
        raise HTTPException(status_code=400, detail="Invalid or corrupted PDF file")

    # Create database record
    policy = Policy(
        filename=file.filename,
        file_path=file_path,
        file_size=f"{size_mb:.2f} MB",
        processing_status=ProcessingStatus.PENDING,
    )
    db.add(policy)
    db.commit()
    db.refresh(policy)

    # Kick off background processing
    background_tasks.add_task(
        process_policy_background,
        policy.id,
        file_path,
        settings.DATABASE_URL,
    )

    return UploadResponse(
        id=policy.id,
        filename=policy.filename,
        processing_status=policy.processing_status.value,
        message="Policy uploaded successfully. Processing has started.",
    )


@router.get("/", response_model=list[PolicyListItem])
async def list_policies(db: Session = Depends(get_db)):
    """List all uploaded policies, newest first."""
    policies = (
        db.query(Policy)
        .order_by(Policy.created_at.desc())
        .all()
    )
    return policies


@router.get("/{policy_id}", response_model=PolicyDetail)
async def get_policy(policy_id: UUID, db: Session = Depends(get_db)):
    """Get full details and AI analysis for a specific policy."""
    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    return policy


@router.post("/{policy_id}/ask", response_model=AskResponse)
async def ask_question(
    policy_id: UUID,
    request: AskRequest,
    db: Session = Depends(get_db),
):
    """
    Ask a question about a specific policy using RAG.
    Flow: embed question → search vector DB → pass context to Groq → return answer.
    """
    # Verify policy exists and is processed
    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")
    if policy.processing_status != ProcessingStatus.COMPLETED:
        raise HTTPException(
            status_code=400,
            detail=f"Policy is still being processed (status: {policy.processing_status.value}). "
                   "Please wait until processing is complete.",
        )

    # RAG: Retrieve relevant chunks from vector DB
    vector_store = VectorStore()
    search_results = vector_store.search(
        query=request.question,
        policy_id=policy_id,
        n_results=5,
    )

    if not search_results:
        return AskResponse(
            question=request.question,
            answer="I couldn't find relevant information in the policy document to answer your question. "
                   "Try rephrasing or ask about specific coverage details.",
            sources=[],
        )

    # Extract the text chunks for context
    context_chunks = [r["text"] for r in search_results]

    # Generate answer using Groq with context
    groq = GroqService()
    answer = groq.answer_question(
        question=request.question,
        context_chunks=context_chunks,
        policy_type=policy.policy_type,
    )

    # Return short excerpts as sources
    sources = [chunk[:200] + "..." if len(chunk) > 200 else chunk for chunk in context_chunks[:3]]

    return AskResponse(
        question=request.question,
        answer=answer,
        sources=sources,
    )


@router.delete("/{policy_id}", response_model=StatusResponse)
async def delete_policy(policy_id: UUID, db: Session = Depends(get_db)):
    """Delete a policy, its file, and its vector embeddings."""
    policy = db.query(Policy).filter(Policy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    # Delete uploaded file
    if policy.file_path and os.path.exists(policy.file_path):
        try:
            os.remove(policy.file_path)
        except OSError as e:
            logger.warning("Failed to delete file %s: %s", policy.file_path, e)

    # Delete vector embeddings
    try:
        vector_store = VectorStore()
        vector_store.delete_policy_chunks(policy_id)
    except Exception as e:
        logger.warning("Failed to delete vector chunks: %s", e)

    # Delete database record
    db.delete(policy)
    db.commit()

    return StatusResponse(
        status="success",
        message=f"Policy '{policy.filename}' deleted successfully",
    )
