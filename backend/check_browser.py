"""Run after building Next with NEXT_PUBLIC_API_URL=http://127.0.0.1:18000."""
import json
import os
import secrets
import subprocess
import sys
import time
from contextlib import ExitStack
from datetime import timedelta
from urllib.request import urlopen

from check_postgres import with_database


def serve(stack, cmd, port, cwd="."):
    process = stack.enter_context(subprocess.Popen(cmd, cwd=cwd))
    stack.callback(process.terminate)
    for _ in range(100):
        if process.poll() is not None:
            raise RuntimeError(f"Server on port {port} exited")
        try:
            with urlopen(f"http://127.0.0.1:{port}/", timeout=1):
                return
        except OSError:
            time.sleep(.2)
    raise TimeoutError(port)


def browser(root):
    os.environ.update(OPENROUTER_API_KEY="", CORS_ORIGINS='["http://127.0.0.1:13000"]')
    from app.services.auth_service import AuthService

    password = secrets.token_urlsafe(18)
    user_ids = subprocess.check_output(
        ["psql", "-h", root, "-d", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"],
        input=f"""
        INSERT INTO users(email, full_name, hashed_password, role) VALUES
        ('admin@example.com','QA Admin','{AuthService.get_password_hash(password)}','admin'),
        ('venue@example.com','QA Venue','{AuthService.get_password_hash(password)}','user');
        SELECT id FROM users WHERE email='venue@example.com';
        SELECT id FROM halls WHERE name='Al-Hamra Event Hall';
        """, text=True).splitlines()
    os.environ["CONTRACTOR_HALLS"] = json.dumps({user_ids[0]: user_ids[1]})
    expired = AuthService.create_access_token({"sub": "guest@example.com"}, timedelta(minutes=-1))
    with ExitStack() as stack:
        if os.getenv("QA_EXPORT") == "1":
            serve(stack, [sys.executable, "-m", "uvicorn", "hosted:app", "--port", "13000",
                          "--log-level", "warning"], 13000)
        else:
            serve(stack, [sys.executable, "-m", "uvicorn", "app.main:app", "--port", "18000",
                          "--log-level", "warning"], 18000)
            serve(stack, ["node_modules/.bin/next", "start", "-H", "127.0.0.1", "-p", "13000"],
                  13000, "../frontend")
        subprocess.run(["node", "check-browser.mjs"], cwd="../frontend", check=True,
                       env=dict(os.environ, QA_PASSWORD=password, QA_EXPIRED=expired, QA_SOCKET=root))


if __name__ == "__main__":
    with_database(browser)
