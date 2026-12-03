"""Transcription routes."""
import os
import uuid
import json
import asyncio
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status, BackgroundTasks, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from sqlalchemy.orm import selectinload

from app.database import get_db, async_session
from app.models import User, Transcription
from app.schemas import TranscriptionResponse, TranscriptionListResponse
from app.auth import get_current_user, get_current_admin
from app.config import settings
from app.services.whisper_service import get_whisper_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/transcriptions", tags=["Transcriptions"])


ALLOWED_EXTENSIONS = {".mp3", ".wav", ".m4a", ".flac", ".ogg", ".wma", ".aac", ".webm", ".mp4"}


def get_file_extension(filename: str) -> str:
    """Get file extension."""
    return os.path.splitext(filename)[1].lower()


async def process_transcription(transcription_id: str):
    """Background task to process transcription."""
    async with async_session() as db:
        result = await db.execute(
            select(Transcription).where(Transcription.id == transcription_id)
        )
        transcription = result.scalar_one_or_none()
        
        if not transcription:
            logger.error(f"Transcription {transcription_id} not found")
            return
        
        try:
            # Update status
            transcription.status = "processing"
            await db.commit()
            
            # Get whisper service
            service = get_whisper_service(
                model_size=settings.WHISPER_MODEL,
                device=settings.DEVICE,
                compute_type=settings.COMPUTE_TYPE
            )
            
            # Run transcription in thread pool
            loop = asyncio.get_event_loop()
            result = await loop.run_in_executor(None, service.transcribe, transcription.filename)
            
            # Update transcription with results
            transcription.status = "completed"
            transcription.text = result["text"]
            transcription.language = result["language"]
            transcription.duration = int(result["duration"])
            transcription.segments_json = json.dumps(result["segments"], ensure_ascii=False)
            transcription.completed_at = datetime.utcnow()
            
            await db.commit()
            logger.info(f"Transcription {transcription_id} completed successfully")
            
        except Exception as e:
            logger.error(f"Transcription {transcription_id} failed: {e}")
            transcription.status = "failed"
            transcription.error_message = str(e)
            await db.commit()


@router.post("/upload", response_model=TranscriptionResponse, status_code=status.HTTP_201_CREATED)
async def upload_audio(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload an audio file for transcription."""
    # Validate file extension
    ext = get_file_extension(file.filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type not allowed. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Read file content
    content = await file.read()
    
    # Check file size
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE // (1024*1024)}MB"
        )
    
    # Create user upload directory
    user_dir = os.path.join(settings.UPLOAD_DIR, current_user.id)
    os.makedirs(user_dir, exist_ok=True)
    
    # Save file
    file_id = str(uuid.uuid4())
    saved_filename = f"{file_id}{ext}"
    file_path = os.path.join(user_dir, saved_filename)
    
    with open(file_path, "wb") as f:
        f.write(content)
    
    # Create transcription record
    transcription = Transcription(
        id=file_id,
        user_id=current_user.id,
        filename=file_path,
        original_filename=file.filename,
        file_size=len(content),
        status="pending"
    )
    db.add(transcription)
    await db.commit()
    await db.refresh(transcription)
    
    # Start background processing
    background_tasks.add_task(process_transcription, transcription.id)
    
    return transcription


@router.get("/", response_model=TranscriptionListResponse)
async def list_transcriptions(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    status_filter: str = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List user's transcriptions."""
    query = select(Transcription).where(Transcription.user_id == current_user.id)
    
    if status_filter:
        query = query.where(Transcription.status == status_filter)
    
    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    # Get paginated results
    query = query.order_by(desc(Transcription.created_at))
    query = query.offset((page - 1) * per_page).limit(per_page)
    
    result = await db.execute(query)
    transcriptions = result.scalars().all()
    
    return TranscriptionListResponse(
        transcriptions=[TranscriptionResponse.model_validate(t) for t in transcriptions],
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/{transcription_id}", response_model=TranscriptionResponse)
async def get_transcription(
    transcription_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific transcription."""
    result = await db.execute(
        select(Transcription).where(
            Transcription.id == transcription_id,
            Transcription.user_id == current_user.id
        )
    )
    transcription = result.scalar_one_or_none()
    
    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcription not found"
        )
    
    return transcription


@router.get("/{transcription_id}/text")
async def get_transcription_text(
    transcription_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get transcription text with segments."""
    result = await db.execute(
        select(Transcription).where(
            Transcription.id == transcription_id,
            Transcription.user_id == current_user.id
        )
    )
    transcription = result.scalar_one_or_none()
    
    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcription not found"
        )
    
    if transcription.status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Transcription is not completed. Current status: {transcription.status}"
        )
    
    segments = json.loads(transcription.segments_json) if transcription.segments_json else []
    
    return {
        "text": transcription.text,
        "language": transcription.language,
        "duration": transcription.duration,
        "segments": segments
    }


@router.delete("/{transcription_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transcription(
    transcription_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a transcription."""
    result = await db.execute(
        select(Transcription).where(
            Transcription.id == transcription_id,
            Transcription.user_id == current_user.id
        )
    )
    transcription = result.scalar_one_or_none()
    
    if not transcription:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcription not found"
        )
    
    # Delete file
    if os.path.exists(transcription.filename):
        os.remove(transcription.filename)
    
    await db.delete(transcription)
    await db.commit()


# Admin routes
@router.get("/admin/all", response_model=TranscriptionListResponse)
async def admin_list_all_transcriptions(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    """Admin: List all transcriptions."""
    query = select(Transcription)
    
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar()
    
    query = query.order_by(desc(Transcription.created_at))
    query = query.offset((page - 1) * per_page).limit(per_page)
    
    result = await db.execute(query)
    transcriptions = result.scalars().all()
    
    return TranscriptionListResponse(
        transcriptions=[TranscriptionResponse.model_validate(t) for t in transcriptions],
        total=total,
        page=page,
        per_page=per_page
    )
