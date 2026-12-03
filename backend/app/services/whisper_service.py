"""Whisper transcription service."""
import json
import logging
import time
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)


class WhisperService:
    """Service for audio transcription using faster-whisper."""
    
    def __init__(self, model_size: str = "medium", device: str = "cuda", compute_type: str = "float16"):
        self.model_size = model_size
        self.device = device
        self.compute_type = compute_type
        self.model = None
    
    def load_model(self):
        """Load the Whisper model."""
        if self.model is None:
            logger.info(f"Loading Whisper model: {self.model_size} on {self.device} ({self.compute_type})")
            try:
                from faster_whisper import WhisperModel
                self.model = WhisperModel(
                    self.model_size,
                    device=self.device,
                    compute_type=self.compute_type
                )
                logger.info("Whisper model loaded successfully")
            except Exception as e:
                logger.error(f"Failed to load Whisper model: {e}")
                # Fallback to CPU if CUDA fails
                if self.device == "cuda":
                    logger.info("Falling back to CPU...")
                    self.model = WhisperModel(
                        self.model_size,
                        device="cpu",
                        compute_type="int8"
                    )
                    logger.info("Whisper model loaded on CPU")
                else:
                    raise
    
    def transcribe(self, audio_path: str) -> Dict[str, Any]:
        """Transcribe an audio file."""
        self.load_model()
        
        logger.info(f"Starting transcription of: {audio_path}")
        start_time = time.time()
        
        try:
            segments, info = self.model.transcribe(
                audio_path,
                beam_size=5,
                language=None,  # Auto-detect language
                vad_filter=True,  # Voice activity detection
                vad_parameters=dict(min_silence_duration_ms=500)
            )
            
            result_segments = []
            full_text = []
            
            for segment in segments:
                result_segments.append({
                    "id": segment.id,
                    "start": round(segment.start, 2),
                    "end": round(segment.end, 2),
                    "text": segment.text.strip()
                })
                full_text.append(segment.text.strip())
            
            elapsed = time.time() - start_time
            
            result = {
                "text": " ".join(full_text),
                "language": info.language,
                "language_probability": round(info.language_probability, 3),
                "duration": round(info.duration, 2),
                "segments": result_segments,
                "processing_time": round(elapsed, 2)
            }
            
            logger.info(f"Transcription completed in {elapsed:.2f}s. Language: {info.language}, Duration: {info.duration:.1f}s")
            return result
            
        except Exception as e:
            logger.error(f"Transcription failed: {e}")
            raise


# Global service instance
whisper_service = None


def get_whisper_service(model_size: str = "medium", device: str = "cuda", compute_type: str = "float16") -> WhisperService:
    """Get or create Whisper service instance."""
    global whisper_service
    if whisper_service is None:
        whisper_service = WhisperService(model_size, device, compute_type)
    return whisper_service
