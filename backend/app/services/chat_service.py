import asyncio
import json
import logging
import re
from uuid import UUID

from fastapi import HTTPException
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from .chat_reviews import ChatReviews, language, local

logger = logging.getLogger(__name__)


class ChatService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def history(self, user_id):
        turns = await self.db.scalar(
            text("SELECT turns FROM chat_memory WHERE user_id = :id"), {"id": user_id}
        )
        # Release the connection while waiting for the model and its tools.
        await self.db.commit()
        return turns or []

    async def remember(self, user_id, turn):
        # Atomic append, keeping the last ten complete exchanges per customer.
        await self.db.execute(text("""
            INSERT INTO chat_memory (user_id, turns) VALUES (:id, CAST(:turn AS jsonb))
            ON CONFLICT (user_id) DO UPDATE SET turns =
                (CASE WHEN jsonb_array_length(chat_memory.turns) >= 10
                      THEN chat_memory.turns - 0 ELSE chat_memory.turns END) || EXCLUDED.turns
        """), {"id": user_id, "turn": json.dumps([turn])})
        await self.db.commit()

    async def get_response(self, user_id: str, message: str):
        message = message.strip()
        turns = await self.history(user_id)
        lang = language(message, turns[-1].get("language", "en") if turns else "en")
        reviews = ChatReviews(self.db, user_id)
        if re.fullmatch(r"(yes|confirm(?: booking| cancellation)?|review|pending review|haan|han|ji|ہاں|جی|تصدیق)[.! ]*", message, re.I):
            return await reviews.current(lang)
        if re.search(r"\b(cancel|cancelled|cancellation|mansookh)\b|منسوخ|کینسل", message, re.I):
            match = re.search(r"\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b", message, re.I)
            if match:
                return await reviews.cancel_review(UUID(match[0]), lang)
            return await reviews.reservations(lang)
        if re.search(r"\b(my bookings|booking history|meri bookings?|my reservations)\b|میری بکنگ", message, re.I):
            return await reviews.reservations(lang)

        fallback = {"message": local(lang,
            "The AI assistant is unavailable. Browse Halls or type ‘My bookings’ to manage reservations.",
            "AI abhi dastiyab nahi. Halls dekhein ya ‘meri bookings’ likhein.",
            "اس وقت اے آئی دستیاب نہیں ہے۔ ہالز دیکھیں یا ’میری بکنگ‘ لکھیں۔")}
        if not settings.OPENROUTER_API_KEY:
            return fallback

        # Bound input size independently of the database retention window.
        recent = []
        remaining = 6500
        for turn in reversed(turns):
            remaining -= len(turn["question"]) + len(turn["answer"])
            if remaining < 0:
                break
            recent.append(turn)
        messages = []
        for turn in reversed(recent):
            messages.extend([HumanMessage(content=turn["question"]), AIMessage(content=turn["answer"])])
        messages.append(HumanMessage(content=message))
        try:
            from ..agent.graph import get_graph
            async with asyncio.timeout(25):
                state = await get_graph().ainvoke({"messages": messages})
            last = state["messages"][-1]
            if isinstance(last, ToolMessage):
                data = json.loads(last.content)
                result = await self.tool_response(data, reviews, lang)
            elif isinstance(last, AIMessage) and last.text.strip() and not last.text.lstrip().startswith(("{", "[", "<")):
                result = {"message": last.text.strip()}
            else:
                return fallback
        except HTTPException as exc:
            await self.db.rollback()
            result = {"message": exc.detail}
        except Exception:
            await self.db.rollback()
            logger.warning("Assistant request failed")
            return fallback

        context = result["message"]
        if result.get("halls"):
            context += "\nOptions: " + json.dumps([
                {k: h[k] for k in ("id", "name", "total_price")} for h in result["halls"]
            ])
        if result.get("review"):
            context += " Awaiting customer decision."
        try:
            await self.remember(user_id, {"question": message, "answer": context, "language": lang})
        except Exception:
            await self.db.rollback()
            logger.warning("Could not save chat history")
        return result

    async def tool_response(self, data, reviews, lang):
        if "draft" in data:
            return await reviews.prepare(data["draft"], lang)
        if "history" in data:
            return await reviews.reservations(lang)
        if "error" in data:
            return {"message": data["error"]}
        if "available" in data:
            data = {"halls": [data] if data["available"] else []}
        halls = data["halls"]
        message = local(lang, "Available halls for your time slot. Prices are totals in PKR.",
                        "Yeh halls aap ke waqt par khali hain. Poori qeemat PKR mein hai.",
                        "یہ ہال آپ کے وقت پر دستیاب ہیں۔ کل قیمت پاکستانی روپے میں ہے۔") if halls else local(
            lang, "No matches. Would you like to change the time, area or budget?",
            "Koi hall nahi mila. Waqt, ilaqa ya budget badlein?",
            "کوئی ہال نہیں ملا۔ کیا آپ وقت، علاقہ یا بجٹ بدلنا چاہیں گے؟")
        return {"message": message, "halls": halls}
