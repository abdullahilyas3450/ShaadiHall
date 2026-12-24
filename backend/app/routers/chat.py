from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from ..database import get_db
from ..schemas.schemas import ChatDecision
from ..services.chat_reviews import ChatReviews
from ..schemas import ChatRequest, ChatResponse
from ..services.chat_service import ChatService
from ..middleware.auth_middleware import get_current_user
from ..models import User
from slowapi import Limiter
from slowapi.util import get_remote_address
from fastapi import Request

limiter = Limiter(key_func=get_remote_address)
router = APIRouter(prefix="/chat", tags=["chat"])

@router.post("/", response_model=ChatResponse)
@limiter.limit("10/minute")
async def chat(
    request: Request,
    chat_data: ChatRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    chat_service = ChatService(db)
    response_data = await chat_service.get_response(
        user_id=str(current_user.id),
        message=chat_data.message,
    )
    return response_data


@router.post("/decision", response_model=ChatResponse)
async def decide(
    decision: ChatDecision,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    reviews = ChatReviews(db, current_user.id)
    result = await reviews.decide(current_user, decision)
    try:
        await ChatService(db).remember(current_user.id, {
            "question": "Confirm" if decision.confirm else "Dismiss",
            "answer": result["message"],
        })
    except Exception:
        await db.rollback()
    return result
