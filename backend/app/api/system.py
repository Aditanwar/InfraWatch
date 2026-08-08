import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from ..core.database import get_db
from ..models.metrics import MetricHistory
from ..services.system_monitor import system_monitor

router = APIRouter()

@router.get("/system", response_model=Dict[str, Any])
def get_current_system():
    """
    Expose current live hardware metrics from psutil collector.
    """
    return system_monitor.collect_metrics()

@router.get("/history", response_model=List[Dict[str, Any]])
def get_metrics_history(db: Session = Depends(get_db), limit: int = 100):
    """
    Returns metrics history from SQLite database for rendering charts on page load.
    """
    history_entries = (
        db.query(MetricHistory)
        .order_by(MetricHistory.timestamp.asc())
        .limit(limit)
        .all()
    )
    
    # Format entries
    result = []
    for entry in history_entries:
        result.append({
            "cpu": entry.cpu,
            "memory": entry.memory,
            "disk": entry.disk,
            "network": {
                "sent": 0,  # Legacy accumulated network
                "received": 0,
                "sent_speed": entry.network_sent_speed,
                "received_speed": entry.network_received_speed
            },
            "connections": entry.connections,
            "latency": entry.latency,
            "errors": entry.errors,
            "timestamp": entry.timestamp.isoformat() + "Z"
        })
    return result
