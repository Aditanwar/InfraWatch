import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    DATABASE_URL: str = Field(default="sqlite:///./infrawatch.db")
    
    # Telegram settings
    TELEGRAM_BOT_TOKEN: str = Field(default="")
    TELEGRAM_CHAT_ID: str = Field(default="")
    TELEGRAM_ENABLED: bool = Field(default=False)
    
    # Thresholds
    CPU_WARNING_THRESHOLD: float = Field(default=75.0)
    CPU_CRITICAL_THRESHOLD: float = Field(default=85.0)
    MEMORY_WARNING_THRESHOLD: float = Field(default=80.0)
    MEMORY_CRITICAL_THRESHOLD: float = Field(default=90.0)
    DISK_WARNING_THRESHOLD: float = Field(default=85.0)
    DISK_CRITICAL_THRESHOLD: float = Field(default=95.0)
    ERROR_WARNING_THRESHOLD: float = Field(default=5.0)
    ERROR_CRITICAL_THRESHOLD: float = Field(default=10.0)
    
    # Intervals
    POLLING_INTERVAL_SECONDS: int = Field(default=5)

settings = Settings()
