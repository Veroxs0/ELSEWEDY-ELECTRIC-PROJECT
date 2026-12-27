"""Public contact inquiries submitted from the website."""
from fastapi import APIRouter
from pydantic import BaseModel, Field

from src.database import get_connection

router = APIRouter(prefix="/contact", tags=["Contact"])


class ContactInquiry(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: str = Field(min_length=3, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    company: str = Field(min_length=2, max_length=150)
    role: str = Field(min_length=1, max_length=80)
    topic: str = Field(min_length=1, max_length=100)
    message: str = Field(default="", max_length=5000)


@router.post("/inquiries", status_code=201)
def submit_inquiry(inquiry: ContactInquiry) -> dict:
    with get_connection() as conn:
        conn.execute(
            """INSERT INTO contact_inquiries
               (full_name, email, company, role, topic, message)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (inquiry.full_name, inquiry.email, inquiry.company, inquiry.role,
             inquiry.topic, inquiry.message),
        )
    return {"message": "Your inquiry has been received."}
