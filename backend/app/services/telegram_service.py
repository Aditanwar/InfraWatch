import httpx
import logging
from ..core.config import settings

logger = logging.getLogger("infrawatch.telegram")

class TelegramService:
    @staticmethod
    async def send_alert(
        message: str, 
        bot_token: str = "", 
        chat_id: str = ""
    ) -> bool:
        # Fallback to env config if not dynamically provided
        token = bot_token or settings.TELEGRAM_BOT_TOKEN
        cid = chat_id or settings.TELEGRAM_CHAT_ID
        
        if not token or not cid:
            logger.warning(
                f"Telegram alert skipped: credentials not configured. Message: {message.strip()}"
            )
            return False
            
        url = f"https://api.telegram.org/bot{token}/sendMessage"
        payload = {
            "chat_id": cid,
            "text": message,
            "parse_mode": "HTML"
        }
        
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(url, json=payload)
                if res.status_code == 200:
                    logger.info("Telegram alert dispatched successfully.")
                    return True
                else:
                    logger.error(
                        f"Telegram API responded with status {res.status_code}: {res.text}"
                    )
                    return False
        except Exception as e:
            logger.error(f"Failed to transmit Telegram message due to connection error: {str(e)}")
            return False
