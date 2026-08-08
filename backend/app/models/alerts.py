from sqlalchemy import Column, Integer, Float, String, DateTime, Boolean
import datetime
from ..core.database import Base

class AlertLog(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    metric = Column(String, index=True)
    value = Column(Float)
    severity = Column(String)  # 'warning' or 'critical'
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    telegram_sent = Column(Boolean, default=False)
