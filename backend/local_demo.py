"""Run a loopback-only demo against a disposable PostgreSQL cluster."""
import json
import os
import secrets
import signal
import subprocess
import sys
from contextlib import ExitStack

from check_browser import serve
from check_postgres import with_database


def demo(root):
    from app.services.auth_service import AuthService

    accounts = {}
    statements = []
    for name in ("customer", "contractor", "admin"):
        email = f"{name}@example.com"
        password = secrets.token_urlsafe(10)
        accounts[email] = password
        role = "admin" if name == "admin" else "user"
        hashed = AuthService.get_password_hash(password)
        statements.append(
            "INSERT INTO users(email, full_name, hashed_password, role) "
            f"VALUES ('{email}', 'Demo {name.title()}', '{hashed}', '{role}');"
        )
    statements.extend([
        "UPDATE bookings SET user_id=(SELECT id FROM users WHERE email='customer@example.com') "
        "WHERE title LIKE '%Demo B008';",
        "SELECT id FROM users WHERE email='contractor@example.com';",
        "SELECT id FROM halls WHERE name='Royal Garden Hall';",
    ])
    contractor, hall = subprocess.check_output(
        ["psql", "-X", "-h", root, "-d", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"],
        input="\n".join(statements), text=True,
    ).splitlines()
    os.environ.update(OPENROUTER_API_KEY="", CONTRACTOR_HALLS=json.dumps({contractor: hall}),
                      CORS_ORIGINS='["http://127.0.0.1:3000","http://localhost:3000"]')
    with ExitStack() as stack:
        serve(stack, [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1",
                      "--port", "18000", "--log-level", "warning"], 18000)
        serve(stack, ["node_modules/.bin/next", "start", "-H", "127.0.0.1", "-p", "3000"],
              3000, "../frontend")
        print("Local demo at http://127.0.0.1:3000 — Ctrl+C to stop and discard data.")
        for email, password in accounts.items():
            print(email, password, flush=True)
        signal.pause()


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, signal.default_int_handler)
    try:
        with_database(demo)
    except KeyboardInterrupt:
        pass
