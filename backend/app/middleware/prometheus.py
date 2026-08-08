import time
import logging
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from prometheus_client import Histogram, Counter, REGISTRY
from ..services.system_monitor import http_tracker

logger = logging.getLogger("infrawatch.middleware")

# Safe helper to register metrics and avoid duplicate definition crashes during FastAPI live reload
def get_or_create_counter(name, documentation, labelnames):
    if name in REGISTRY._names_to_collectors:
        return REGISTRY._names_to_collectors[name]
    return Counter(name, documentation, labelnames=labelnames)

def get_or_create_histogram(name, documentation, labelnames, buckets=None):
    if name in REGISTRY._names_to_collectors:
        return REGISTRY._names_to_collectors[name]
    kwargs = {"labelnames": labelnames}
    if buckets:
        kwargs["buckets"] = buckets
    return Histogram(name, documentation, **kwargs)

# Metrics definitions
HTTP_REQUESTS_TOTAL = get_or_create_counter(
    "http_requests_total", 
    "Total HTTP Requests Count", 
    ["method", "endpoint", "status_code"]
)

HTTP_ERRORS_TOTAL = get_or_create_counter(
    "http_errors_total", 
    "Total HTTP Request Errors (status >= 500)", 
    ["method", "endpoint", "status_code"]
)

HTTP_REQUEST_DURATION = get_or_create_histogram(
    "http_request_duration_seconds", 
    "HTTP request execution latency in seconds", 
    ["method", "endpoint", "status"]
)

class PrometheusMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Skip metrics scraping routes to avoid bloating traffic stats
        path = request.url.path
        if path in ["/metrics", "/health", "/ws"]:
            return await call_next(request)

        start_time = time.time()
        method = request.method
        
        try:
            response = await call_next(request)
            duration_sec = time.time() - start_time
            duration_ms = duration_sec * 1000.0
            status_code = str(response.status_code)
            
            is_error = response.status_code >= 500
            
            # Update local live sliding window for dashboard charts
            http_tracker.record(is_error, duration_ms)
            
            # Update Prometheus registry
            HTTP_REQUESTS_TOTAL.labels(method=method, endpoint=path, status_code=status_code).inc()
            HTTP_REQUEST_DURATION.labels(method=method, endpoint=path, status=status_code).observe(duration_sec)
            
            if is_error:
                HTTP_ERRORS_TOTAL.labels(method=method, endpoint=path, status_code=status_code).inc()

            return response
            
        except Exception as e:
            duration_sec = time.time() - start_time
            duration_ms = duration_sec * 1000.0
            
            # Record execution fault
            http_tracker.record(True, duration_ms)
            
            HTTP_REQUESTS_TOTAL.labels(method=method, endpoint=path, status_code="500").inc()
            HTTP_ERRORS_TOTAL.labels(method=method, endpoint=path, status_code="500").inc()
            HTTP_REQUEST_DURATION.labels(method=method, endpoint=path, status="500").observe(duration_sec)
            
            raise e
