import asyncio
import datetime
import logging
import time
from typing import Dict
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.database import SessionLocal
from ..models.settings import SystemSettings
from ..models.alerts import AlertLog
from .system_monitor import system_monitor
from .telegram_service import TelegramService

logger = logging.getLogger("infrawatch.alerts")

class AlertEngine:
    def __init__(self):
        self.running = False
        # Cooldown management: dict mapping alert key to timestamp of last notification dispatch
        self.cooldowns: Dict[str, float] = {
            "cpu": 0.0,
            "memory": 0.0,
            "disk": 0.0,
            "errors": 0.0
        }
        # Cooldown duration in seconds (5 minutes)
        self.cooldown_duration = 300.0

    async def get_current_settings(self) -> SystemSettings:
        db: Session = SessionLocal()
        try:
            config = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
            if not config:
                # Seed settings row if missing
                config = SystemSettings(id=1)
                db.add(config)
                db.commit()
                db.refresh(config)
            return config
        except Exception as e:
            logger.error(f"Failed to query database settings: {str(e)}")
            # Return config defaults
            return SystemSettings(
                cpu_warning_threshold=settings.CPU_WARNING_THRESHOLD,
                cpu_critical_threshold=settings.CPU_CRITICAL_THRESHOLD,
                memory_warning_threshold=settings.MEMORY_WARNING_THRESHOLD,
                memory_critical_threshold=settings.MEMORY_CRITICAL_THRESHOLD,
                disk_warning_threshold=settings.DISK_WARNING_THRESHOLD,
                disk_critical_threshold=settings.DISK_CRITICAL_THRESHOLD,
                error_warning_threshold=settings.ERROR_WARNING_THRESHOLD,
                error_critical_threshold=settings.ERROR_CRITICAL_THRESHOLD,
                polling_interval_seconds=settings.POLLING_INTERVAL_SECONDS,
                telegram_enabled=settings.TELEGRAM_ENABLED,
                telegram_bot_token=settings.TELEGRAM_BOT_TOKEN,
                telegram_chat_id=settings.TELEGRAM_CHAT_ID
            )
        finally:
            db.close()

    async def run(self):
        self.running = True
        logger.info("Alert Evaluation Engine background task active.")
        
        # Wait a few seconds for metrics history to compile
        await asyncio.sleep(5)
        
        while self.running:
            try:
                # Read latest threshold parameters from SQLite
                config = await self.get_current_settings()
                
                # Fetch recent metrics snapshot
                metrics = system_monitor.collect_metrics()
                
                await self.evaluate_rules(metrics, config)
                
            except Exception as e:
                logger.error(f"Error executing Alert Engine iteration: {str(e)}")
                
            await asyncio.sleep(30) # Runs every 30 seconds

    async def evaluate_rules(self, metrics: dict, config: SystemSettings):
        now = time.time()
        
        rules = [
            {
                "key": "cpu",
                "value": metrics["cpu"],
                "warn_thr": config.cpu_warning_threshold,
                "crit_thr": config.cpu_critical_threshold,
                "display": "CPU Utilization"
            },
            {
                "key": "memory",
                "value": metrics["memory"],
                "warn_thr": config.memory_warning_threshold,
                "crit_thr": config.memory_critical_threshold,
                "display": "Memory Allocation"
            },
            {
                "key": "disk",
                "value": metrics["disk"],
                "warn_thr": config.disk_warning_threshold,
                "crit_thr": config.disk_critical_threshold,
                "display": "Disk Partition Space"
            },
            {
                "key": "errors",
                "value": metrics["errors"],
                "warn_thr": config.error_warning_threshold,
                "crit_thr": config.error_critical_threshold,
                "display": "HTTP Request Error Rate"
            }
        ]

        for rule in rules:
            key = rule["key"]
            val = rule["value"]
            warn = rule["warn_thr"]
            crit = rule["crit_thr"]
            display = rule["display"]
            
            severity = None
            if val >= crit:
                severity = "critical"
            elif val >= warn:
                severity = "warning"
                
            if severity:
                # Rule breached! Check cooldown
                last_sent = self.cooldowns[key]
                if now - last_sent >= self.cooldown_duration:
                    # Cooldown cleared. Dispatch alert.
                    logger.warning(f"BREACH: {display} has crossed threshold level ({val:.1f}%)")
                    
                    # Format alert text
                    alert_time = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
                    status_emoji = "🚨" if severity == "critical" else "⚠️"
                    
                    message = (
                        f"{status_emoji} <b>InfraWatch Alert: {severity.upper()}</b>\n\n"
                        f"<b>Metric:</b> {display}\n"
                        f"<b>Current Value:</b> {val:.1f}%\n"
                        f"<b>Server:</b> localhost\n"
                        f"<b>Time:</b> {alert_time}\n\n"
                        f"Threshold level exceeded ({'Critical: ' + str(crit) + '%' if severity == 'critical' else 'Warning: ' + str(warn) + '%'}).\n"
                        f"Please investigate immediately."
                    )
                    
                    telegram_sent = False
                    if config.telegram_enabled:
                        telegram_sent = await TelegramService.send_alert(
                            message=message,
                            bot_token=config.telegram_bot_token,
                            chat_id=config.telegram_chat_id
                        )
                    
                    # Record alert log entry in SQLite
                    loop = asyncio.get_event_loop()
                    await loop.run_in_executor(
                        None, 
                        self.log_alert_to_db, 
                        key, 
                        val, 
                        severity, 
                        telegram_sent
                    )
                    
                    # Set cooldown timestamp
                    self.cooldowns[key] = now
                else:
                    logger.info(
                        f"Threshold breached for {display} ({val:.1f}%), but muted due to 5m cooldown."
                    )

    def log_alert_to_db(self, metric: str, value: float, severity: str, telegram_sent: bool):
        db: Session = SessionLocal()
        try:
            alert = AlertLog(
                metric=metric,
                value=value,
                severity=severity,
                timestamp=datetime.datetime.utcnow(),
                telegram_sent=telegram_sent
            )
            db.add(alert)
            db.commit()
        except Exception as e:
            logger.error(f"Failed to write Alert log entry to database: {str(e)}")
            db.rollback()
        finally:
            db.close()

alert_engine = AlertEngine()
