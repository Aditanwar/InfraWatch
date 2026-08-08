from fastapi import WebSocket
from typing import List, Dict, Any
import logging

logger = logging.getLogger("infrawatch.websocket")

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"Client connected. Active count: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"Client disconnected. Active count: {len(self.active_connections)}")

    async def send_personal_message(self, message: Dict[str, Any], websocket: WebSocket):
        try:
            await websocket.send_json(message)
        except Exception as e:
            logger.error(f"Failed to transmit personal websocket message: {str(e)}")

    async def broadcast(self, message: Dict[str, Any]):
        disconnected_sockets = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected_sockets.append(connection)
                
        # Cleanup stale connections
        for stale in disconnected_sockets:
            self.disconnect(stale)

manager = ConnectionManager()
