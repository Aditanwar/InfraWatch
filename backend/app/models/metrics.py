from sqlalchemy import Column, Integer, Float, DateTime
import datetime
from ..core.database import Base

class MetricHistory(Base):
    __tablename__ = "metrics_history"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    cpu = Column(Float)
    memory = Column(Float)
    disk = Column(Float)
    network_sent_speed = Column(Float)
    network_received_speed = Column(Float)
    connections = Column(Integer)
    latency = Column(Float)
    errors = Column(Float)
