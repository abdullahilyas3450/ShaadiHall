from datetime import datetime
from typing import Annotated, TypedDict

from langchain_core.messages import SystemMessage
from langchain_openrouter import ChatOpenRouter
from langgraph.graph import END
from langgraph.graph.message import add_messages

from ..config import settings
from ..services.booking_service import LAHORE
from .tools import search_available_halls, prepare_booking, check_hall_availability, show_bookings


class BookingState(TypedDict):
    messages: Annotated[list, add_messages]


TOOLS = [search_available_halls, prepare_booking, check_hall_availability, show_bookings]
llm = ChatOpenRouter(
    model="openrouter/free", api_key=settings.OPENROUTER_API_KEY,
    temperature=0, max_tokens=480, max_retries=1,
).bind_tools(TOOLS)

SYSTEM_PROMPT = """You help with Lahore event halls only. Match the customer's language:
English, Urdu script or Roman Urdu. Be concise and ask one question at a time.
Extract all supplied details. Reuse earlier answers. Clarify ambiguous dates, AM/PM and
overnight end dates. Never invent a time, guest count, phone, hall ID or price.
Use Lahore local YYYY-MM-DD HH:MM for both times. Use English spellings for areas.
For search collect event type, guests, area, total PKR budget and both times.
For a specific hall check availability using its name or ID and both times.
For the chosen hall collect event type, guests, both times and a phone number.
Use prepare_booking only with a UUID returned by a tool and details from the customer.
For history or cancellations call show_bookings. Never ask for account details.
Call at most one tool. The app displays results and handles confirmations.
You cannot book or cancel. Never claim success, provide fabricated results or output raw tool JSON."""


async def agent_node(state: BookingState):
    today = datetime.now(LAHORE).date()
    messages = [SystemMessage(content=f"{SYSTEM_PROMPT}\nToday in Lahore is {today}.")] + state["messages"]
    response = await llm.ainvoke(messages)
    if len(response.tool_calls) > 1 or response.invalid_tool_calls:
        raise ValueError("Expected at most one valid tool request")
    return {"messages": [response]}


def should_continue(state: BookingState):
    return "tools" if state["messages"][-1].tool_calls else END
