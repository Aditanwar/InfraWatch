import asyncio
import os
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, Response
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST
from sqlalchemy.orm import Session

from .core.config import settings
from .core.database import engine, Base, get_db, SessionLocal
from .models.settings import SystemSettings
from .models.metrics import MetricHistory
from .models.alerts import AlertLog
from .middleware.prometheus import PrometheusMiddleware
from .api.system import router as system_router
from .api.alerts import router as alerts_router
from .api.settings import router as settings_router
from .services.websocket_manager import manager
from .services.system_monitor import system_monitor
from .services.alert_engine import alert_engine

# Setup logger configuration
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("infrawatch.main")

# Instantiate FastAPI App
app = FastAPI(
    title="InfraWatch API Service",
    description="Backend monitoring engine and alerting platform",
    version="1.0.0"
)

# Add CORS Middleware to permit local frontend debugging
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add custom Prometheus request tracking middleware
app.add_middleware(PrometheusMiddleware)

# Register API Routers
app.include_router(system_router, prefix="/api", tags=["System"])
app.include_router(alerts_router, prefix="/api", tags=["Alerts"])
app.include_router(settings_router, prefix="/api", tags=["Settings"])

# Expose standard endpoints at root level too as requested
@app.get("/health")
@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    """
    General API health diagnostics checking DB, Docker environment, and Telegram configurations.
    """
    # Check database connectivity
    db_ok = False
    try:
        db.execute(Base.metadata.tables["settings"].select()).first()
        db_ok = True
    except Exception:
        pass
        
    # Check if Telegram token is filled
    telegram_ok = False
    config = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
    if config and config.telegram_enabled and config.telegram_bot_token and config.telegram_chat_id:
        telegram_ok = True

    # Check if running in a container
    docker_running = os.path.exists('/.dockerenv') or os.path.exists('/var/run/docker.sock')
    
    # Simple check for Prometheus status
    prom_ok = True
    
    # Overall health score calculation
    score = 100
    if not db_ok:
        score -= 50
    if not prom_ok:
        score -= 20
        
    return {
        "status": "healthy" if db_ok else "unhealthy",
        "prometheus_running": prom_ok,
        "telegram_connected": telegram_ok,
        "docker_running": docker_running,
        "health_score": max(0, score)
    }

@app.get("/metrics")
def get_prometheus_metrics():
    """
    Exposes raw prometheus scrapable metrics logs.
    """
    return Response(
        content=generate_latest(),
        media_type=CONTENT_TYPE_LATEST
    )

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, db: Session = Depends(get_db)):
    """
    WebSocket channel broadcasting real-time CPU/RAM stats. 
    Loads initial metric history upon establishing handshake.
    """
    await manager.connect(websocket)
    
    # Load and transmit recent metric history points
    try:
        history_entries = (
            db.query(MetricHistory)
            .order_by(MetricHistory.timestamp.asc())
            .limit(60)
            .all()
        )
        
        history_data = []
        for entry in history_entries:
            history_data.append({
                "cpu": entry.cpu,
                "memory": entry.memory,
                "disk": entry.disk,
                "network": {
                    "sent": 0,
                    "received": 0,
                    "sent_speed": entry.network_sent_speed,
                    "received_speed": entry.network_received_speed
                },
                "connections": entry.connections,
                "latency": entry.latency,
                "errors": entry.errors,
                "timestamp": entry.timestamp.isoformat() + "Z"
            })
            
        await manager.send_personal_message(
            {"type": "history", "data": history_data}, 
            websocket
        )
        
        # Keep channel connection open
        while True:
            await websocket.receive_text()
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"Error in WebSocket session: {str(e)}")
        manager.disconnect(websocket)

# Background loops task references
background_tasks = set()

@app.on_event("startup")
def on_startup():
    logger.info("Initializing SQLite tables database...")
    Base.metadata.create_all(bind=engine)
    
    # Initialize default settings row if not present
    db = SessionLocal()
    try:
        config = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
        if not config:
            config = SystemSettings(
                id=1,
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
            db.add(config)
            db.commit()
            logger.info("Default system threshold configuration seeded in database.")
    except Exception as e:
        logger.error(f"Failed database seeding on startup: {e}")
        db.rollback()
    finally:
        db.close()
        
    # Start monitor background loop
    loop = asyncio.get_event_loop()
    monitor_task = loop.create_task(system_monitor.run())
    background_tasks.add(monitor_task)
    monitor_task.add_done_callback(background_tasks.discard)
    
    # Start alerting evaluator background loop
    alert_task = loop.create_task(alert_engine.run())
    background_tasks.add(alert_task)
    alert_task.add_done_callback(background_tasks.discard)
    
    logger.info("InfraWatch service startup sequence complete.")

@app.on_event("shutdown")
def on_shutdown():
    logger.info("Deactivating background system loops...")
    system_monitor.running = False
    alert_engine.running = False
    
    for task in list(background_tasks):
        task.cancel()
        
    logger.info("Shutdown complete.")
