import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from ..core.database import get_db
from ..models.alerts import AlertLog
from ..models.settings import SystemSettings
from ..services.telegram_service import TelegramService

router = APIRouter()

@router.get("/alerts", response_model=List[Dict[str, Any]])
def get_alerts(db: Session = Depends(get_db), limit: int = 50):
    """
    Returns the history of recent warning and critical alerts.
    """
    logs = (
        db.query(AlertLog)
        .order_by(AlertLog.timestamp.desc())
        .limit(limit)
        .all()
    )
    
    return [
        {
            "id": log.id,
            "metric": log.metric,
            "value": log.value,
            "severity": log.severity,
            "timestamp": log.timestamp.isoformat() + "Z",
            "telegram_sent": log.telegram_sent
        }
        for log in logs
    ]

@router.post("/alerts/test", response_model=Dict[str, Any])
async def trigger_test_alert(db: Session = Depends(get_db)):
    """
    Simulates a hardware alert (CPU at 91.5%), sends Telegram text, and records it.
    """
    # Fetch Telegram settings from DB
    config = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
    telegram_enabled = config.telegram_enabled if config else False
    bot_token = config.telegram_bot_token if config else ""
    chat_id = config.telegram_chat_id if config else ""

    alert_time = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    
    # Message body
    message = (
        f"🚨 <b>InfraWatch Alert: CRITICAL</b>\n\n"
        f"<b>Metric:</b> CPU Utilization\n"
        f"<b>Current Value:</b> 91.5%\n"
        f"<b>Server:</b> localhost\n"
        f"<b>Time:</b> {alert_time}\n\n"
        f"Threshold exceeded. Investigate immediately (TEST)."
    )

    telegram_sent = False
    if telegram_enabled:
        telegram_sent = await TelegramService.send_alert(
            message=message,
            bot_token=bot_token,
            chat_id=chat_id
        )

    # Save test log to SQLite
    try:
        new_log = AlertLog(
            metric="cpu",
            value=91.5,
            severity="critical",
            timestamp=datetime.datetime.utcnow(),
            telegram_sent=telegram_sent
        )
        db.add(new_log)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to record alert in database: {str(e)}"
        )

    return {
        "status": "success",
        "message": f"Test alert dispatched. Telegram delivered: {telegram_sent}",
        "data": {
            "metric": "cpu",
            "value": 91.5,
            "severity": "critical",
            "telegram_sent": telegram_sent
        }
    }

@router.delete("/alerts")
def clear_alerts_history(db: Session = Depends(get_db)):
    """
    Deletes all historical logs from the alert timeline.
    """
    try:
        db.query(AlertLog).delete()
        db.commit()
        return {"status": "success", "message": "Alert history cleared."}
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database purge failed: {str(e)}"
        )
