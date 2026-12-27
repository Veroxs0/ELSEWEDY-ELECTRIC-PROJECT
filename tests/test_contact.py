import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from pydantic import ValidationError
from fastapi import FastAPI
from fastapi.testclient import TestClient

from src import database
from src.routes.contact_routes import ContactInquiry, router


class ContactInquiryTests(unittest.TestCase):
    def test_submission_is_stored(self):
        with tempfile.TemporaryDirectory() as directory:
            db_path = Path(directory) / "test.db"
            with patch.object(database, "DB_PATH", db_path):
                database.init_schema()
                app = FastAPI()
                app.include_router(router)
                with TestClient(app) as client:
                    response = client.post("/contact/inquiries", json={
                        "full_name": "Test Engineer", "email": "test@example.com",
                        "company": "Example Company", "role": "Engineering",
                        "topic": "Request a Demo", "message": "Please contact me.",
                    })
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json()["message"], "Your inquiry has been received.")
            with closing(sqlite3.connect(db_path)) as conn:
                row = conn.execute("SELECT email, topic FROM contact_inquiries").fetchone()
            self.assertEqual(row, ("test@example.com", "Request a Demo"))

    def test_invalid_email_is_rejected(self):
        with self.assertRaises(ValidationError):
            ContactInquiry(full_name="Test Engineer", email="invalid",
                           company="Example Company", role="Engineering", topic="Demo")


if __name__ == "__main__":
    unittest.main()
