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

    def test_confirmation_email(self):
        from app.agent import utility

        args = ("guest@example.com", "A & B", "123", "Hall", "June 15", "Wedding", 100)
        with patch.object(utility.smtplib, "SMTP") as smtp:
            self.assertEqual(utility._send_confirmation_email(*args), "disabled")
            smtp.assert_not_called()
            with patch.object(utility, "EMAIL_SENDER", "demo@example.com"), \
                    patch.object(utility, "EMAIL_PASSWORD", "offline"):
                self.assertEqual(utility._send_confirmation_email(*args), "sent")
                server = smtp.return_value.__enter__.return_value
                server.starttls.assert_called_once()
                self.assertEqual(server.sendmail.call_args.args[:2], ("demo@example.com", args[0]))
                server.sendmail.side_effect = OSError()
                self.assertEqual(utility._send_confirmation_email(*args), "failed")
