"""Initialize a new demo database without creating public default credentials."""

import asyncio
import secrets
from pathlib import Path

from sqlalchemy import select

from app.database import AsyncSessionLocal, Base, engine
from app.models import User
from app.services.auth_service import AuthService


async def init_db():
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            await conn.exec_driver_sql(Path(__file__).with_name("phase2.sql").read_text())
            await conn.exec_driver_sql(Path(__file__).with_name("phase3.sql").read_text())

        # seed_csv.py needs a placeholder owner for historical demo bookings.
        async with AsyncSessionLocal() as session:
            email = "user@example.com"
            if await session.scalar(select(User.id).where(User.email == email)) is None:
                session.add(User(
                    email=email,
                    full_name="Demo Booking Owner",
                    hashed_password=AuthService.get_password_hash(secrets.token_urlsafe(32)),
                    role="user",
                    is_active=False,
                ))
                await session.commit()
        print("Demo schema and booking owner ready.")
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(init_db())
