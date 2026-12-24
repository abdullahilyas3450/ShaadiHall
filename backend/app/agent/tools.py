import json
from datetime import datetime
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException
from langchain_core.tools import tool
from sqlalchemy import func, or_, select

from ..database import AsyncSessionLocal
from ..models import Hall
from ..services.booking_service import LAHORE, duration_hours, occupied, price


def slot(start_time, end_time):
    def local(value):
        return datetime.strptime(value, "%Y-%m-%d %H:%M").replace(tzinfo=LAHORE)
    start, end = local(start_time), local(end_time)
    return start, end, duration_hours(start, end)


def describe(hall, hours):
    return {
        "id": str(hall.id), "name": hall.name, "location": hall.location,
        "capacity": hall.capacity, "total_price": float(price(hall.price_per_hour, hours)),
        "price_per_hour": float(hall.price_per_hour), "description": hall.description or "",
        "image_url": hall.image_url or "",
    }


def error(exc):
    detail = exc.detail if isinstance(exc, HTTPException) else "Check dates, times and booking details."
    return json.dumps({"error": detail})


@tool
async def search_available_halls(event_type: str, guests: int, area: str, budget: float,
                                 start_time: str, end_time: str) -> str:
    """Find up to five halls within the total PKR budget. Both times are YYYY-MM-DD HH:MM in Lahore."""
    try:
        start, end, hours = slot(start_time, end_time)
        areas = [a.strip() for a in area.lower().replace(" or ", ",").replace("/", ",").split(",") if a.strip()]
        if not areas or guests <= 0 or budget <= 0:
            raise ValueError
        query = select(Hall).where(
            Hall.is_active.is_(True), Hall.capacity >= guests,
            or_(*(func.lower(Hall.location).contains(a, autoescape=True) for a in areas)),
            func.round(Hall.price_per_hour * hours, 2) <= Decimal(str(budget)),
            ~occupied(start, end),
        ).order_by(Hall.price_per_hour, Hall.id).limit(5)
        async with AsyncSessionLocal() as db:
            halls = await db.scalars(query)
            return json.dumps({"halls": [describe(h, hours) for h in halls]})
    except (ValueError, HTTPException) as exc:
        return error(exc)


@tool
async def check_hall_availability(hall_query: str, start_time: str, end_time: str) -> str:
    """Check a hall UUID or exact name. Both times are YYYY-MM-DD HH:MM in Lahore."""
    try:
        start, end, hours = slot(start_time, end_time)
        try:
            match = Hall.id == UUID(hall_query)
        except ValueError:
            match = func.lower(Hall.name) == hall_query.strip().lower()
        async with AsyncSessionLocal() as db:
            rows = (await db.execute(select(Hall, occupied(start, end)).where(
                match, Hall.is_active.is_(True)
            ).limit(2))).all()
            if len(rows) != 1:
                return json.dumps({"error": "Specify a unique active hall."})
            hall, busy = rows[0]
            return json.dumps({**describe(hall, hours), "available": not busy})
    except (ValueError, HTTPException) as exc:
        return error(exc)


@tool
async def prepare_booking(hall_id: str, customer_phone: str, event_type: str, guests: int,
                          start_time: str, end_time: str) -> str:
    """Request a review of the chosen hall. Never reserves it. Both times are YYYY-MM-DD HH:MM in Lahore."""
    return json.dumps({"draft": dict(hall_id=hall_id, customer_phone=customer_phone,
                                    event_type=event_type, guests=guests,
                                    start_time=start_time, end_time=end_time)})


@tool
async def show_bookings() -> str:
    """Show the signed-in customer's reservations and cancellation controls."""
    return json.dumps({"history": True})
