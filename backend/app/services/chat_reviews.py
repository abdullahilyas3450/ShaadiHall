"""Account-bound, short-lived reviews. No language model has access to decide()."""
from decimal import Decimal
import json
import re
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select, text

from ..agent.tools import slot
from ..models import Booking, Hall
from ..schemas import BookingCreate
from .booking_service import BookingService, LAHORE, occupied, price


def language(message, previous="en"):
    if re.search(r"[\u0600-\u06ff]", message):
        return "ur"
    if re.search(r"\b(mujhe|mujhay|meri|mera|dikhao|chahiye|chahye|karna|karo|karni|hai|hain|shaadi|kitne|liye|mehmaan|batao)\b", message, re.I):
        return "roman"
    if re.search(r"\b(my|please|show|want|need|what|bookings|find)\b", message, re.I):
        return "en"
    return previous


def local(lang, en, roman, ur):
    return {"ur": ur, "roman": roman}.get(lang, en)


def summary(booking, hall):
    return {
        "booking_id": str(booking.id), "hall_name": hall.name, "title": booking.title,
        "start_time": booking.start_time.astimezone(LAHORE).isoformat(),
        "end_time": booking.end_time.astimezone(LAHORE).isoformat(),
        "status": booking.status, "total_price": str(booking.total_price),
    }


class ChatReviews:
    def __init__(self, db, user_id):
        self.db = db
        self.user_id = user_id

    def owned(self):
        return select(Booking, Hall).join(Hall).where(Booking.user_id == self.user_id)

    async def reservations(self, lang):
        rows = await self.db.execute(self.owned().order_by(
            Booking.created_at.desc(), Booking.id.desc()
        ).limit(10))
        items = [summary(b, h) for b, h in rows]
        message = local(lang, "Recent bookings. Select one to review cancellation.",
                        "Aap ki bookings. Cancel karne ke liye booking chunein.",
                        "آپ کی حالیہ بکنگز۔ منسوخی کے لیے بکنگ منتخب کریں۔") if items else local(
            lang, "You have no bookings yet.", "Abhi koi booking nahi hai.", "ابھی کوئی بکنگ نہیں ہے۔")
        return {"message": message, "reservations": items}

    async def prepare(self, draft, lang):
        try:
            start, end, hours = slot(draft["start_time"], draft["end_time"])
            hall_id = UUID(draft["hall_id"])
        except ValueError as exc:
            raise HTTPException(422, "Choose a hall and specify both dates and times.") from exc
        phone = re.sub(r"[ ()-]", "", draft["customer_phone"])
        if not re.fullmatch(r"\+?[0-9]{7,15}", phone):
            raise HTTPException(422, "Please enter a valid contact number.")
        row = (await self.db.execute(select(Hall, occupied(start, end)).where(
            Hall.id == hall_id, Hall.is_active.is_(True)
        ))).first()
        if not row or row[1]:
            raise HTTPException(409, "That slot is unavailable. Please choose a different time.")
        hall = row[0]
        if not 0 < draft["guests"] <= hall.capacity:
            raise HTTPException(422, f"Choose between 1 and {hall.capacity} guests.")
        title = draft["event_type"].strip()
        if not title or len(title) > 100:
            raise HTTPException(422, "Please specify the event type.")
        return await self.save({
            "action": "book", "hall_name": hall.name, "hall_id": str(hall.id),
            "start_time": start.isoformat(), "end_time": end.isoformat(),
            "title": title, "guests": draft["guests"], "phone": phone,
            "total_price": str(price(hall.price_per_hour, hours)),
        }, lang)

    async def cancel_review(self, booking_id, lang):
        row = (await self.db.execute(self.owned().where(
            Booking.id == booking_id, Booking.status != "cancelled"
        ))).first()
        if not row:
            raise HTTPException(404, "No matching active booking.")
        return await self.save({"action": "cancel", **summary(*row)}, lang)

    async def save(self, details, lang):
        details["language"] = lang
        review_id = await self.db.scalar(text("""
            INSERT INTO chat_reviews (user_id, details) VALUES (:id, CAST(:details AS jsonb))
            ON CONFLICT (user_id) DO UPDATE SET details = EXCLUDED.details,
                review_id = EXCLUDED.review_id, expires_at = EXCLUDED.expires_at
            RETURNING review_id
        """), {"id": self.user_id, "details": json.dumps(details)})
        await self.db.commit()
        message = local(lang, "Review the details and confirm within 10 minutes. Nothing has changed yet.",
                        "Tafseel dekh kar 10 minute mein confirm karein. Abhi koi tabdeeli nahi hui.",
                        "تفصیل دیکھ کر دس منٹ میں تصدیق کریں۔ ابھی کوئی تبدیلی نہیں ہوئی۔")
        return {"message": message, "review": {**details, "review_id": str(review_id)}}

    async def current(self, lang):
        row = (await self.db.execute(text("""
            SELECT review_id, details FROM chat_reviews
            WHERE user_id = :id AND expires_at > now()
        """), {"id": self.user_id})).first()
        if not row:
            return {"message": local(lang, "No active review. Start a new request or check My bookings.",
                                     "Koi review baqi nahi. Meri bookings dekhein.",
                                     "کوئی جائزہ باقی نہیں۔ اپنی بکنگز دیکھیں۔")}
        message = local(lang, "Use the buttons below to confirm or dismiss this request.",
                         "Neeche button se tasdeeq karein ya rehne dein.",
                         "نیچے دیے گئے بٹن سے تصدیق کریں یا رہنے دیں۔")
        return {"message": message, "review": {**row.details, "review_id": str(row.review_id)}}

    async def decide(self, user, decision):
        # Consuming the review and changing the booking share one transaction.
        details = await self.db.scalar(text("""
            DELETE FROM chat_reviews WHERE user_id = :id AND review_id = :review
            AND expires_at > now() RETURNING details
        """), {"id": user.id, "review": decision.review_id})
        if not details:
            raise HTTPException(409, "This review expired or was replaced. Check My Bookings.")
        lang = details["language"]
        if not decision.confirm:
            await self.db.commit()
            return {"message": local(lang, "No changes made.", "Koi tabdeeli nahi hui.", "کوئی تبدیلی نہیں ہوئی۔")}
        if details["action"] == "cancel":
            row = (await self.db.execute(self.owned().where(
                Booking.id == UUID(details["booking_id"]), Booking.status != "cancelled"
            ).with_for_update(of=Booking))).first()
            if not row or summary(*row) != {k: v for k, v in details.items() if k not in ("action", "language")}:
                raise HTTPException(409, "The booking changed. Check My Bookings.")
            booking, hall = row
            booking.status = "cancelled"
            await self.db.commit()
            message = local(lang, "Booking cancelled.", "Booking cancel ho gayi.", "بکنگ منسوخ ہو گئی۔")
            return {"message": f"{message} {hall.name} · {booking.id}", "booking": summary(booking, hall)}

        request = BookingCreate(
            hall_id=details["hall_id"], title=details["title"], guests=details["guests"],
            start_time=details["start_time"], end_time=details["end_time"],
            notes=f"Phone: {details['phone']}, Guests: {details['guests']}",
        )
        booking = await BookingService.create_booking(
            self.db, user, request, expected_total=Decimal(details["total_price"])
        )
        message = local(lang, "Booking confirmed!", "Mubarak ho! Booking confirm ho gayi.", "مبارک ہو! بکنگ کی تصدیق ہو گئی۔")
        return {"message": f"{message} {booking.hall.name} · PKR {booking.total_price:,.2f}",
                "booking": {**summary(booking, booking.hall), "email_sent": booking.email_status}}
