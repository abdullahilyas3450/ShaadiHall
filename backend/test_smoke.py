"""Offline startup checks. Run with python -m unittest test_smoke."""
import os
import secrets
import unittest
from unittest.mock import patch


class StartupTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        env = {
            "DATABASE_URL": "postgresql+asyncpg://localhost/test",
            "JWT_SECRET_KEY": secrets.token_urlsafe(48),
            "OPENROUTER_API_KEY": "offline-test",
            "EMAIL_SENDER": "",
            "EMAIL_PASSWORD": "",
        }
        cls.enterClassContext(patch.dict(os.environ, env))

    def test_api(self):
        from fastapi.testclient import TestClient
        from app.main import app

        with TestClient(app) as client:
            self.assertEqual(client.get("/health").json(), {"status": "ok"})
            self.assertEqual(client.get("/bookings/me").status_code, 401)
            self.assertIn("/chat/", client.get("/openapi.json").json()["paths"])

    def test_password(self):
        from app.services.auth_service import AuthService

        password = secrets.token_urlsafe(24)
        hashed = AuthService.get_password_hash(password)
        self.assertTrue(AuthService.verify_password(password, hashed))

    def test_agent_import(self):
        from app.agent.graph import get_graph
        self.assertTrue(callable(get_graph))
