import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class UserRole(str, enum.Enum):
    user = "user"
    approver = "approver"
    engineer = "engineer"


class Category(str, enum.Enum):
    infrastructure = "Infrastructure"
    application = "Application"


class Priority(str, enum.Enum):
    low = "Low"
    medium = "Medium"
    high = "High"


class TicketStatus(str, enum.Enum):
    pending_approval = "Pending Approval"
    approved = "Approved"
    assigned = "Assigned"
    in_progress = "In Progress"
    resolved = "Resolved"
    rejected = "Rejected"


class ApprovalStatus(str, enum.Enum):
    pending = "Pending"
    approved = "Approved"
    rejected = "Rejected"


class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, index=True)
    name          = Column(String, nullable=False)
    email         = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role          = Column(String, default="user", nullable=False)

    tickets_created = relationship(
        "Ticket", foreign_keys="Ticket.created_by", back_populates="creator"
    )


class Ticket(Base):
    __tablename__ = "tickets"

    id                   = Column(Integer, primary_key=True, index=True)
    title                = Column(String, nullable=False)
    description          = Column(String, nullable=False)
    category             = Column(String, nullable=False)
    priority             = Column(String, nullable=False)
    status               = Column(String, default="Pending Approval", nullable=False)
    approval_status      = Column(String, default="Pending", nullable=False)
    created_by           = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to          = Column(String, nullable=True)
    created_at           = Column(DateTime, default=datetime.utcnow, nullable=False)
    first_responded_at   = Column(DateTime, nullable=True)
    response_sla_deadline   = Column(DateTime, nullable=False)
    resolution_sla_deadline = Column(DateTime, nullable=False)
    response_sla_status     = Column(String, default="ACTIVE", nullable=False)
    resolution_sla_status   = Column(String, default="ACTIVE", nullable=False)

    creator = relationship("User", foreign_keys=[created_by], back_populates="tickets_created")
