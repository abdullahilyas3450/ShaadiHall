import asyncio
import time

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select
from ..database import AsyncSessionLocal
from ..models import User
from ..services.auth_service import AuthService
from ..ws_manager import manager

router = APIRouter(prefix="/ws", tags=["websocket"])

@router.websocket("/admin/bookings")
async def websocket_admin_bookings(websocket: WebSocket):
    # Keep bearer tokens out of reverse proxy request URLs.
    await websocket.accept()
    try:
        token = await asyncio.wait_for(websocket.receive_text(), timeout=8)
    except WebSocketDisconnect:
        return
    except (TimeoutError, KeyError):
        await websocket.close(code=1008)
        return

    payload = AuthService.decode_token(token)
    if not payload or payload.get("type") == "refresh" or payload.get("role") != "admin":
        await websocket.close(code=1008)
        return

    async with AsyncSessionLocal() as db:
        admin_id = await db.scalar(select(User.id).where(
            User.email == payload.get("sub"), User.role == "admin", User.is_active.is_(True)
        ))
    if not admin_id:
        await websocket.close(code=1008)
        return

    await manager.connect_admin(websocket)
    try:
        async with asyncio.timeout(max(0, payload["exp"] - time.time())):
            while True:
                await websocket.receive_text()
    except TimeoutError:
        await websocket.close(code=4001)
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(websocket)
