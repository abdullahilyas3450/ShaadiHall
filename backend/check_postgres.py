"""Run with python check_postgres.py. Creates a private, disposable PostgreSQL cluster."""
import os
import secrets
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import AsyncMock, patch


def check():
    from fastapi.testclient import TestClient
    from langchain_core.messages import AIMessage
    from app.main import app
    from app.agent import nodes
    from app.routers.chat import limiter
    # A full scripted conversation runs in seconds from one test address.
    limiter.enabled = False

    with TestClient(app) as client:
        def account(name):
            data = dict(email=f"{name}@example.com", full_name=name, password=secrets.token_hex(16))
            client.post("/auth/register", json=data).raise_for_status()
            tokens = client.post("/auth/login", json=data).raise_for_status().json()
            refresh = {"Authorization": "Bearer " + tokens["refresh_token"]}
            assert client.get("/bookings/me", headers=refresh).status_code == 401
            return {"Authorization": "Bearer " + tokens["access_token"]}

        first, second = account("first"), account("second")
        halls = client.get("/halls/").raise_for_status().json()
        assert len(halls) == 50
        hall = next(h for h in halls if h["name"] == "Al-Hamra Event Hall")
        payload = dict(hall_id=hall["id"], title="Demo", start_time="2040-06-15T18:00:00+05:00",
                       end_time="2040-06-15T20:30:00+05:00")

        def reserve(headers):
            return client.post("/bookings/", json=payload, headers=headers)

        with ThreadPoolExecutor(2) as pool:
            results = list(pool.map(reserve, [first, second]))
        assert sorted(r.status_code for r in results) == [200, 409], results
        winner = next(i for i, r in enumerate(results) if r.is_success)
        booking = results[winner].json()
        assert float(booking["total_price"]) == 21250
        owner, other = (first, second) if winner == 0 else (second, first)
        cancel = "/bookings/" + booking["id"] + "/cancel"
        assert client.patch(cancel, headers=other).status_code == 404
        assert client.post("/bookings/", headers=first, json={**payload, "start_time": "2040-06-15T18:00"}).status_code == 422
        print("Concurrent requests, hourly price, ownership and token checks passed")

        def chat(headers, name, args):
            tool = AIMessage(content="", tool_calls=[dict(id=secrets.token_hex(8), name=name, args=args)])
            llm = AsyncMock()
            llm.ainvoke.side_effect = [tool, AIMessage(content="Done")]
            with patch.object(nodes, "llm", llm):
                result = client.post("/chat/", headers=headers, json={"message": name}).raise_for_status().json()
            messages = llm.ainvoke.call_args_list
            assert len(messages) == 1, result
            return result, messages[0].args[0]

        times = dict(start_time="2040-06-15 18:00", end_time="2040-06-15 20:30")
        query = dict(event_type="Wedding", guests=100, area="Gulberg", budget=21250, **times)
        busy, _ = chat(first, "search_available_halls", query)
        assert hall["id"] not in [h["id"] for h in busy["halls"] or []]
        assert client.patch(cancel, headers=owner).raise_for_status().json()["status"] == "cancelled"
        free, history = chat(first, "search_available_halls", query)
        assert len(history) == 4
        assert next(h for h in free["halls"] if h["id"] == hall["id"])["total_price"] == 21250
        request = dict(hall_id=hall["id"], guests=100, event_type="Wedding", customer_phone="03000000000", **times)
        draft, history = chat(second, "prepare_booking", request)
        assert len(history) == 2
        assert draft["booking"] is None and draft["review"]["action"] == "book", draft
        def decide(headers, review, confirm=True):
            return client.post("/chat/decision", headers=headers, json={
                "review_id": review["review_id"], "confirm": confirm,
            })
        assert decide(first, draft["review"]).status_code == 409
        assert not [b for b in client.get("/bookings/me", headers=second).json() if b["status"] == "confirmed"]
        # Only the current quote is usable. Typed agreement redisplays it.
        previous = draft
        draft, _ = chat(second, "prepare_booking", request)
        assert decide(second, previous["review"]).status_code == 409
        review = client.post("/chat/", headers=second, json={"message": "yes"}).raise_for_status().json()
        assert review["booking"] is None and review["review"] == draft["review"]

        async def change(sql):
            from app.database import AsyncSessionLocal
            from sqlalchemy import text
            async with AsyncSessionLocal() as db:
                await db.execute(text(sql))
                await db.commit()

        client.portal.call(change, "UPDATE chat_reviews SET expires_at = now() - interval '1 minute'")
        assert decide(second, draft["review"]).status_code == 409
        draft, _ = chat(second, "prepare_booking", request)
        client.portal.call(change, "UPDATE halls SET price_per_hour = price_per_hour + 1")
        assert decide(second, draft["review"]).status_code == 409
        client.portal.call(change, "UPDATE halls SET price_per_hour = price_per_hour - 1")
        draft, _ = chat(second, "prepare_booking", request)
        confirmed = decide(second, draft["review"]).raise_for_status().json()
        assert decide(second, draft["review"]).status_code == 409
        assert float(confirmed["booking"]["total_price"]) == 21250
        assert confirmed["booking"]["email_sent"] == "disabled"
        history = client.get("/bookings/me", headers=second).raise_for_status().json()
        assert [b["id"] for b in history if b["status"] == "confirmed"] == [confirmed["booking"]["booking_id"]]
        assert history[0]["status"] == "confirmed"
        duplicate, _ = chat(first, "prepare_booking", request)
        assert duplicate["booking"] is None
        assert reserve(first).status_code == 409
        payload.update(start_time="2040-06-15T16:00:00+05:00", end_time="2040-06-15T19:00:00+05:00")
        assert reserve(first).status_code == 409
        payload.update(start_time="2040-06-15T20:30:00+05:00", end_time="2040-06-15T22:00:00+05:00")
        assert reserve(first).status_code == 200
        def say(headers, message):
            return client.post("/chat/", headers=headers, json={"message": message})
        bid = confirmed["booking"]["booking_id"]
        failed_model = AsyncMock()
        failed_model.ainvoke.side_effect = TimeoutError()
        with patch.object(nodes, "llm", failed_model):
            assert "unavailable" in say(first, "find a hall").json()["message"]
        print("Expired, replaced and repriced reviews, typed agreement and model failure checks passed")
        from app.config import settings
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            assert "unavailable" in say(second, "hello").json()["message"]
            assert "دستیاب" in say(second, "سلام").json()["message"]
            assert "Aap" in say(second, "meri bookings").json()["message"]
            assert say(first, "cancel " + bid).status_code == 404
            review = say(second, "cancel " + bid).json()["review"]
            assert review["action"] == "cancel"
            assert decide(second, review, False).is_success
            assert say(second, "My bookings").json()["reservations"][0]["status"] == "confirmed"
            review = say(second, "cancel " + bid).json()["review"]
            assert decide(second, review).json()["booking"]["status"] == "cancelled"
            assert decide(second, review).status_code == 409
        print("Offline history, review identity, replay protection, dismissal and cancellation passed")
        print("Chat search, cancellation, memory isolation, AI booking and adjacent slots passed")


def with_database(run):
    os.chdir(Path(__file__).resolve().parent)
    with TemporaryDirectory(prefix="shaadi-", dir="/tmp") as root:
        cluster = root + "/db"
        os.environ.update(DATABASE_URL=f"postgresql+asyncpg:///postgres?host={root}",
                          JWT_SECRET_KEY=secrets.token_urlsafe(48), OPENROUTER_API_KEY="offline",
                          EMAIL_PASSWORD="", EMAIL_SENDER="", CONTRACTOR_HALLS="{}")
        subprocess.run(["initdb", "-D", cluster, "--auth-local=trust", "--auth-host=reject",
                        "--no-locale", "-E", "UTF8"], check=True, stdout=subprocess.DEVNULL)
        ctl = ["pg_ctl", "-D", cluster]
        subprocess.run(ctl + ["-o", f"-h '' -k {root}", "-l", root + "/log", "start"], check=True)
        try:
            for script in ("init_db.py", "init_db.py", "seed_csv.py"):
                subprocess.run([sys.executable, script], check=True)
            run(root)
        finally:
            subprocess.run(ctl + ["stop"], check=True)


if __name__ == "__main__":
    with_database(lambda root: check())
