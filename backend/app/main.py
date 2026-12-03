"""Main FastAPI application."""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routes.auth_routes import router as auth_router
from app.routes.transcription_routes import router as transcription_router
from app.routes.user_routes import router as user_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    logger.info("Starting Whisper Transcription Service...")
    logger.info(f"Model: {settings.WHISPER_MODEL}, Device: {settings.DEVICE}, Compute: {settings.COMPUTE_TYPE}")
    
    # Initialize database
    os.makedirs("data", exist_ok=True)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    await init_db()
    logger.info("Database initialized")
    
    # Create admin user if no users exist
    from app.database import async_session
    from app.models import User
    from app.auth import get_password_hash
    from sqlalchemy import select
    
    async with async_session() as db:
        result = await db.execute(select(User))
        users = result.scalars().all()
        if not users:
            admin = User(
                username="admin",
                email="admin@local.transcribe",
                hashed_password=get_password_hash("admin123"),
                full_name="Administrator",
                is_admin=True
            )
            db.add(admin)
            await db.commit()
            logger.info("Default admin user created (username: admin, password: admin123)")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Whisper Transcription Service...")


app = FastAPI(
    title="Whisper Transcription Service",
    description="Local audio transcription service powered by Whisper AI",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:80", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(transcription_router)
app.include_router(user_router)


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "whisper-transcription"}


@app.get("/api/status")
async def get_status():
    """Get service status."""
    return {
        "status": "running",
        "model": settings.WHISPER_MODEL,
        "device": settings.DEVICE,
        "compute_type": settings.COMPUTE_TYPE,
        "max_file_size_mb": settings.MAX_FILE_SIZE // (1024 * 1024)
    }
