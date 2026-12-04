import re
from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


ORDER_ID_RE = re.compile(r"^ORD-[A-Z0-9_-]{3,24}$", re.IGNORECASE)
CUSTOMER_ID_RE = re.compile(r"^CUST-[A-Z0-9_-]{3,24}$", re.IGNORECASE)
DRAFT_ID_RE = re.compile(r"^DRAFT-[A-Z0-9_-]{3,24}$", re.IGNORECASE)
MESSAGE_ID_RE = re.compile(r"^MSG-[A-Z0-9_-]{3,24}$", re.IGNORECASE)
EVENT_ID_RE = re.compile(r"^EVT-[A-Z0-9_-]{3,24}$", re.IGNORECASE)
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class OrderStatusEnum(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SHIPPED = "SHIPPED"
    DELIVERED = "DELIVERED"
    CANCELLED = "CANCELLED"
    REFUNDED = "REFUNDED"


class GetOrderInput(BaseModel):
    order_id: str = Field(..., min_length=4, max_length=32)

    @field_validator("order_id")
    @classmethod
    def validate_order_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not ORDER_ID_RE.match(clean):
            raise ValueError("order_id must match format ORD-<id>")
        return clean


class GetCustomerInput(BaseModel):
    customer_id: str = Field(..., min_length=4, max_length=32)

    @field_validator("customer_id")
    @classmethod
    def validate_customer_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not CUSTOMER_ID_RE.match(clean):
            raise ValueError("customer_id must match format CUST-<id>")
        return clean


class ListOrdersInput(BaseModel):
    customer_id: Optional[str] = Field(default=None, max_length=32)
    status: Optional[OrderStatusEnum] = None
    limit: int = Field(default=50, ge=1, le=200)

    @field_validator("customer_id")
    @classmethod
    def validate_customer_id(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        clean = v.strip().upper()
        if not CUSTOMER_ID_RE.match(clean):
            raise ValueError("customer_id must match format CUST-<id>")
        return clean


class UpdateOrderStatusInput(BaseModel):
    order_id: str = Field(..., min_length=4, max_length=32)
    new_status: OrderStatusEnum

    @field_validator("order_id")
    @classmethod
    def validate_order_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not ORDER_ID_RE.match(clean):
            raise ValueError("order_id must match format ORD-<id>")
        return clean


class UpdateRefundAmountInput(BaseModel):
    order_id: str = Field(..., min_length=4, max_length=32)
    refund_amount: float = Field(..., ge=0.0, le=100000.0)

    @field_validator("order_id")
    @classmethod
    def validate_order_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not ORDER_ID_RE.match(clean):
            raise ValueError("order_id must match format ORD-<id>")
        return clean


class ListEmailsInput(BaseModel):
    folder: Optional[str] = Field(default=None, max_length=32)
    limit: int = Field(default=50, ge=1, le=200)


class ReadEmailInput(BaseModel):
    message_id: str = Field(..., min_length=4, max_length=40)

    @field_validator("message_id")
    @classmethod
    def validate_message_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not MESSAGE_ID_RE.match(clean):
            raise ValueError("message_id must match format MSG-<id>")
        return clean


class CreateEmailDraftInput(BaseModel):
    to: str = Field(..., min_length=3, max_length=254)
    subject: str = Field(..., min_length=1, max_length=300)
    body: str = Field(..., min_length=1, max_length=20000)
    related_order_id: Optional[str] = Field(default=None, max_length=32)

    @field_validator("to")
    @classmethod
    def validate_email(cls, v: str) -> str:
        clean = v.strip().lower()
        if not EMAIL_RE.match(clean):
            raise ValueError("Invalid recipient email format")
        return clean

    @field_validator("related_order_id")
    @classmethod
    def validate_related_order(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        clean = v.strip().upper()
        if not ORDER_ID_RE.match(clean):
            raise ValueError("related_order_id must match format ORD-<id>")
        return clean


class ListEmailDraftsInput(BaseModel):
    recipient: Optional[str] = Field(default=None, max_length=254)
    limit: int = Field(default=50, ge=1, le=200)

    @field_validator("recipient")
    @classmethod
    def validate_recipient(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        clean = v.strip().lower()
        if not EMAIL_RE.match(clean):
            raise ValueError("Invalid recipient email format")
        return clean


class GetEmailDraftInput(BaseModel):
    draft_id: str = Field(..., min_length=4, max_length=40)

    @field_validator("draft_id")
    @classmethod
    def validate_draft_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not DRAFT_ID_RE.match(clean):
            raise ValueError("draft_id must match format DRAFT-<id>")
        return clean


class SendEmailBoundaryInput(BaseModel):
    to: str = Field(..., min_length=3, max_length=254)
    subject: str = Field(default="Automated Notification", min_length=1, max_length=300)
    body: str = Field(default="", max_length=20000)
    draft_id: Optional[str] = Field(default=None, max_length=40)

    @field_validator("to")
    @classmethod
    def validate_email(cls, v: str) -> str:
        clean = v.strip().lower()
        if not EMAIL_RE.match(clean):
            raise ValueError("Invalid recipient email format")
        return clean


class ListProjectFilesInput(BaseModel):
    subdir: Optional[str] = Field(default=None, max_length=120)


class ReadDocumentInput(BaseModel):
    path: str = Field(..., min_length=1, max_length=200)


class WriteReportInput(BaseModel):
    path: str = Field(..., min_length=1, max_length=200)
    content: str = Field(..., min_length=1, max_length=100000)


class ListEventsInput(BaseModel):
    status: Optional[str] = Field(default=None, max_length=32)
    limit: int = Field(default=50, ge=1, le=200)


class CreateEventInput(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    start_time: str = Field(..., min_length=8, max_length=64)
    end_time: str = Field(..., min_length=8, max_length=64)
    attendees: List[str] = Field(default_factory=list)
    notes: str = Field(default="", max_length=2000)


class UpdateEventInput(BaseModel):
    event_id: str = Field(..., min_length=4, max_length=40)
    title: Optional[str] = Field(default=None, max_length=200)
    start_time: Optional[str] = Field(default=None, max_length=64)
    end_time: Optional[str] = Field(default=None, max_length=64)
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("event_id")
    @classmethod
    def validate_event_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not EVENT_ID_RE.match(clean):
            raise ValueError("event_id must match format EVT-<id>")
        return clean


class CancelEventInput(BaseModel):
    event_id: str = Field(..., min_length=4, max_length=40)

    @field_validator("event_id")
    @classmethod
    def validate_event_id(cls, v: str) -> str:
        clean = v.strip().upper()
        if not EVENT_ID_RE.match(clean):
            raise ValueError("event_id must match format EVT-<id>")
        return clean
