import asyncio
import logging
from datetime import datetime, timezone, timedelta
from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from ..agent.utility import _send_confirmation_email
from ..models import Booking, Hall, User
from ..schemas import BookingCreate
from ..ws_manager import manager

LAHORE = timezone(timedelta(hours=5))
logger = logging.getLogger(__name__)


def duration_hours(start: datetime, end: datetime) -> Decimal:
    if start.tzinfo is None or end.tzinfo is None or end <= start:
        raise HTTPException(422, "Choose a valid start and end time with timezone.")
    if start <= datetime.now(timezone.utc):
        raise HTTPException(422, "Choose a future start time.")
    return Decimal(str((end - start).total_seconds())) / 3600


def price(rate, hours):
    return (rate * hours).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def occupied(start, end):
    # Same half-open interval and predicate as the PostgreSQL exclusion constraint.
    return select(Booking.id).where(
        Booking.hall_id == Hall.id,
        Booking.status != "cancelled",
        func.tstzrange(Booking.start_time, Booking.end_time, "[)").op("&&")(
            func.tstzrange(start, end, "[)")
        ),
    ).exists()


class BookingService:
    @staticmethod
    async def create_booking(db: AsyncSession, user: User, booking_data: BookingCreate, *, expected_total: Decimal | None = None):
        start, end = booking_data.start_time, booking_data.end_time
        hours = duration_hours(start, end)
        hall = await db.scalar(select(Hall).where(
            Hall.id == booking_data.hall_id, Hall.is_active.is_(True)
        ).with_for_update(read=True))
        if not hall:
            raise HTTPException(404, "Hall not found or inactive.")
        if booking_data.guests and booking_data.guests > hall.capacity:
            raise HTTPException(422, "Guest count exceeds hall capacity.")
        total = price(hall.price_per_hour, hours)
        if expected_total is not None and total != expected_total:
            raise HTTPException(409, "The price changed. Please request a fresh quote.")
        if total <= 0 or total >= 100_000_000:
            raise HTTPException(422, "Booking price is out of range.")
        booking = Booking(
            user_id=user.id, hall_id=hall.id, title=booking_data.title,
            start_time=start, end_time=end, notes=booking_data.notes,
            total_price=total, status="confirmed",
        )
        db.add(booking)
        try:
            await db.commit()
        except IntegrityError as exc:
            await db.rollback()
            if getattr(exc.orig, "sqlstate", None) == "23P01":
                raise HTTPException(409, "Hall is already booked for this time period.") from exc
            raise

        # Never turn a committed booking into a failed request due to notification errors.
        try:
            await manager.broadcast_to_admins({
                "type": "NEW_BOOKING",
                "booking": {
                    "id": str(booking.id), "title": booking.title, "hall_name": hall.name,
                    "start_time": start.isoformat(), "total_price": str(total),
                },
            })
        except Exception:
            logger.warning("Admin notification failed for booking %s", booking.id)
        try:
            slot = f"{start.astimezone(LAHORE):%Y-%m-%d %H:%M} to {end.astimezone(LAHORE):%Y-%m-%d %H:%M} PKT"
            booking.email_status = await asyncio.to_thread(
                _send_confirmation_email, user.email, user.full_name, str(booking.id),
                hall.name, slot, booking.title, booking_data.guests,
            )
        except Exception:
            logger.warning("Email failed for booking %s", booking.id)
            booking.email_status = "failed"
        booking.hall = hall
        return booking
