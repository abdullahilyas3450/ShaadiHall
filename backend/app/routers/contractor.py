from pydantic import AwareDatetime, BaseModel
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db
from ..middleware.auth_middleware import get_current_user
from ..models import Booking, Hall, User

router = APIRouter(prefix="/contractor", tags=["contractor"])


class Slot(BaseModel):
    start_time: AwareDatetime
    end_time: AwareDatetime
    status: str


class Schedule(BaseModel):
    venue: str
    slots: list[Slot]


@router.get("/schedule", response_model=Schedule)
async def schedule(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    hall_id = settings.CONTRACTOR_HALLS.get(user.id)
    if not hall_id:
        raise HTTPException(403, "No venue assigned")
    hall = await db.get(Hall, hall_id)
    if not hall:
        raise HTTPException(404, "Venue unavailable")
    slots = await db.execute(
        select(Booking.start_time, Booking.end_time, Booking.status)
        .where(Booking.hall_id == hall_id, Booking.end_time > func.now(), Booking.status != "cancelled")
        .order_by(Booking.start_time)
    )
    return {"venue": hall.name, "slots": slots.mappings().all()}
