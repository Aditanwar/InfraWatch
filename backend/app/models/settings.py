from sqlalchemy import Column, Integer, Float, Boolean, String
from ..core.database import Base

class SystemSettings(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True, default=1)
    cpu_warning_threshold = Column(Float, default=75.0)
    cpu_critical_threshold = Column(Float, default=85.0)
    memory_warning_threshold = Column(Float, default=80.0)
    memory_critical_threshold = Column(Float, default=90.0)
    disk_warning_threshold = Column(Float, default=85.0)
    disk_critical_threshold = Column(Float, default=95.0)
    error_warning_threshold = Column(Float, default=5.0)
    error_critical_threshold = Column(Float, default=10.0)
    polling_interval_seconds = Column(Integer, default=5)
    
    # Telegram config
    telegram_enabled = Column(Boolean, default=False)
    telegram_bot_token = Column(String, default="")
    telegram_chat_id = Column(String, default="")
