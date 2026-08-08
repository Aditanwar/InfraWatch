from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field
from typing import Dict, Any

from ..core.database import get_db
from ..models.settings import SystemSettings

router = APIRouter()

class SettingsSchema(BaseModel):
    cpu_warning_threshold: float = Field(..., ge=0, le=100)
    cpu_critical_threshold: float = Field(..., ge=0, le=100)
    memory_warning_threshold: float = Field(..., ge=0, le=100)
    memory_critical_threshold: float = Field(..., ge=0, le=100)
    disk_warning_threshold: float = Field(..., ge=0, le=100)
    disk_critical_threshold: float = Field(..., ge=0, le=100)
    error_warning_threshold: float = Field(..., ge=0, le=100)
    error_critical_threshold: float = Field(..., ge=0, le=100)
    polling_interval_seconds: int = Field(..., ge=1, le=300)
    telegram_enabled: bool
    telegram_bot_token: str = Field(default="")
    telegram_chat_id: str = Field(default="")

@router.get("/settings", response_model=SettingsSchema)
def get_settings(db: Session = Depends(get_db)):
    """
    Retrieves current dashboard settings from SQLite.
    """
    config = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
    if not config:
        # Seed settings database with default parameters
        config = SystemSettings(id=1)
        db.add(config)
        db.commit()
        db.refresh(config)
    
    return config

@router.post("/settings", response_model=Dict[str, Any])
def update_settings(payload: SettingsSchema, db: Session = Depends(get_db)):
    """
    Saves new configurations for thresholds and Telegram parameters.
    """
    config = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
    if not config:
        config = SystemSettings(id=1)
        db.add(config)
        
    try:
        config.cpu_warning_threshold = payload.cpu_warning_threshold
        config.cpu_critical_threshold = payload.cpu_critical_threshold
        config.memory_warning_threshold = payload.memory_warning_threshold
        config.memory_critical_threshold = payload.memory_critical_threshold
        config.disk_warning_threshold = payload.disk_warning_threshold
        config.disk_critical_threshold = payload.disk_critical_threshold
        config.error_warning_threshold = payload.error_warning_threshold
        config.error_critical_threshold = payload.error_critical_threshold
        config.polling_interval_seconds = payload.polling_interval_seconds
        config.telegram_enabled = payload.telegram_enabled
        config.telegram_bot_token = payload.telegram_bot_token
        config.telegram_chat_id = payload.telegram_chat_id
        
        db.commit()
        return {"status": "success", "message": "Settings updated."}
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update settings in database: {str(e)}"
        )
