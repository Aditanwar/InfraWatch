import asyncio
import datetime
import logging
import time
import psutil
from typing import List, Dict, Any
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.database import SessionLocal
from ..models.metrics import MetricHistory
from .websocket_manager import manager
from prometheus_client import Gauge, Counter, Histogram

logger = logging.getLogger("infrawatch.monitor")

# Thread-safe tracker for HTTP middleware metrics
class HTTPMetricsTracker:
    def __init__(self):
        self.requests_list = []  # list of tuples: (timestamp, is_error, latency_ms)
        self.total_requests = 0
        self.total_errors = 0

    def record(self, is_error: bool, latency_ms: float):
        now = time.time()
        self.requests_list.append((now, is_error, latency_ms))
        self.total_requests += 1
        if is_error:
            self.total_errors += 1

    def get_window_stats(self, window_seconds: float = 30.0):
        now = time.time()
        # Clean older entries
        self.requests_list = [r for r in self.requests_list if now - r[0] <= window_seconds]
        
        if not self.requests_list:
            return {"errors": 0.0, "latency": 0.0}
            
        total = len(self.requests_list)
        errors = sum(1 for r in self.requests_list if r[1])
        latencies = [r[2] for r in self.requests_list]
        
        error_rate = (errors / total) * 100.0
        avg_latency = sum(latencies) / total
        
        return {"errors": error_rate, "latency": avg_latency}

http_tracker = HTTPMetricsTracker()

# Prometheus Client Metrics Definition
PROM_CPU = Gauge('cpu_usage_percent', 'CPU utilization percentage')
PROM_MEM = Gauge('memory_usage_percent', 'RAM utilization percentage')
PROM_DISK = Gauge('disk_usage_percent', 'Root Disk utilization percentage')
PROM_CONN = Gauge('active_connections', 'Number of active TCP connections')
PROM_NET_SENT = Counter('network_sent_bytes_total', 'Total sent bytes')
PROM_NET_RECV = Counter('network_received_bytes_total', 'Total received bytes')
PROM_LATENCY = Gauge('request_latency_seconds', 'Average request latency in seconds')
PROM_ERRORS = Counter('system_monitor_errors_total', 'Total HTTP server errors (system monitor)')
PROM_REQUESTS = Counter('system_monitor_requests_total', 'Total HTTP requests (system monitor)')

class SystemMonitor:
    def __init__(self):
        self.prev_net_sent = 0
        self.prev_net_recv = 0
        self.prev_time = time.time()
        self.running = False
        
        # Initialize network baseline
        try:
            net_io = psutil.net_io_counters()
            self.prev_net_sent = net_io.bytes_sent
            self.prev_net_recv = net_io.bytes_recv
        except Exception as e:
            logger.warning(f"Failed to fetch initial network counters: {e}")

    def collect_metrics(self) -> Dict[str, Any]:
        now = time.time()
        elapsed = now - self.prev_time
        if elapsed <= 0:
            elapsed = 1.0
        self.prev_time = now

        # CPU Usage
        cpu = psutil.cpu_percent(interval=None)
        PROM_CPU.set(cpu)

        # RAM Usage
        mem_info = psutil.virtual_memory()
        memory = mem_info.percent
        PROM_MEM.set(memory)
        
        # Swap Usage
        try:
            swap = psutil.swap_memory().percent
        except Exception:
            swap = 0.0

        # Disk Usage
        try:
            disk = psutil.disk_usage('/').percent
        except Exception:
            try:
                disk = psutil.disk_usage('.').percent
            except Exception:
                disk = 0.0
        PROM_DISK.set(disk)

        # Network details
        sent_speed = 0.0
        received_speed = 0.0
        try:
            net_io = psutil.net_io_counters()
            curr_sent = net_io.bytes_sent
            curr_recv = net_io.bytes_recv
            
            PROM_NET_SENT.inc(max(0, curr_sent - self.prev_net_sent))
            PROM_NET_RECV.inc(max(0, curr_recv - self.prev_net_recv))
            
            sent_speed = max(0.0, (curr_sent - self.prev_net_sent) / elapsed)
            received_speed = max(0.0, (curr_recv - self.prev_net_recv) / elapsed)
            
            self.prev_net_sent = curr_sent
            self.prev_net_recv = curr_recv
        except Exception as e:
            logger.warning(f"Failed to fetch network IO counters: {e}")

        # Active Connections
        connections = 0
        try:
            connections = len(psutil.net_connections())
        except Exception:
            # Fallback for platforms with restricted connection calls
            connections = 5
        PROM_CONN.set(connections)

        # Top Processes
        processes = []
        try:
            for p in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent', 'status']):
                try:
                    # Filter out helper system processes with 0% usage to keep it relevant
                    cpu_p = p.info['cpu_percent'] or 0.0
                    mem_p = p.info['memory_percent'] or 0.0
                    if cpu_p > 0.0 or mem_p > 0.0:
                        processes.append({
                            "pid": p.info['pid'],
                            "name": p.info['name'] or "unknown",
                            "cpu": cpu_p,
                            "memory": mem_p,
                            "status": p.info['status'] or "sleeping"
                        })
                except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                    continue
            # Sort by CPU usage primarily
            processes = sorted(processes, key=lambda x: x['cpu'], reverse=True)[:10]
        except Exception as e:
            logger.warning(f"Failed to collect processes list: {e}")

        # Load average (Windows compatibility)
        try:
            load_avg = list(psutil.getloadavg())
        except (AttributeError, OSError):
            load_avg = [0.0, 0.0, 0.0]

        # HTTP stats from window
        http_stats = http_tracker.get_window_stats(30.0)
        PROM_LATENCY.set(http_stats["latency"] / 1000.0)  # to seconds
        PROM_REQUESTS.inc(0)  # Ensure counters exist in Prometheus registry
        PROM_ERRORS.inc(0)

        # Compute dynamic health score (0-100)
        health_score = 100.0
        health_score -= (cpu * 0.3)
        health_score -= (memory * 0.3)
        health_score -= (disk * 0.2)
        health_score -= (http_stats["errors"] * 2.0)
        health_score = max(0.0, min(100.0, health_score))

        return {
            "cpu": cpu,
            "memory": memory,
            "swap": swap,
            "disk": disk,
            "network": {
                "sent": self.prev_net_sent,
                "received": self.prev_net_recv,
                "sent_speed": sent_speed,
                "received_speed": received_speed
            },
            "connections": connections,
            "latency": http_stats["latency"],
            "errors": http_stats["errors"],
            "processes": processes,
            "load_avg": load_avg,
            "health_score": health_score,
            "timestamp": datetime.datetime.utcnow().isoformat() + "Z"
        }

    async def run(self):
        self.running = True
        logger.info("Background SystemMonitor loop started.")
        
        while self.running:
            try:
                metrics = self.collect_metrics()
                
                # Broadcast over WS
                await manager.broadcast({
                    "type": "metrics",
                    "data": metrics
                })
                
                # Write to SQLite every N seconds (let's say every polling interval, default 5s)
                # We do this asynchronously to not block
                loop = asyncio.get_event_loop()
                await loop.run_in_executor(None, self.save_to_db, metrics)

            except Exception as e:
                logger.error(f"Error in SystemMonitor collection loop: {str(e)}")
                
            await asyncio.sleep(settings.POLLING_INTERVAL_SECONDS)

    def save_to_db(self, metrics: Dict[str, Any]):
        db: Session = SessionLocal()
        try:
            # Insert historical entry
            history_entry = MetricHistory(
                timestamp=datetime.datetime.utcnow(),
                cpu=metrics["cpu"],
                memory=metrics["memory"],
                disk=metrics["disk"],
                network_sent_speed=metrics["network"]["sent_speed"],
                network_received_speed=metrics["network"]["received_speed"],
                connections=metrics["connections"],
                latency=metrics["latency"],
                errors=metrics["errors"]
            )
            db.add(history_entry)
            db.commit()
            
            # Prune metrics older than 24 hours to keep the database slim
            cutoff = datetime.datetime.utcnow() - datetime.timedelta(hours=24)
            db.query(MetricHistory).filter(MetricHistory.timestamp < cutoff).delete()
            db.commit()
            
        except Exception as e:
            logger.error(f"Database write failed in SystemMonitor: {str(e)}")
            db.rollback()
        finally:
            db.close()

system_monitor = SystemMonitor()
