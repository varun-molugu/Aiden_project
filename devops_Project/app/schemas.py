from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from app.models import UserRole, Category, Priority, TicketStatus, ApprovalStatus


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: UserRole = UserRole.user


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: UserRole

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str


class AssignTicket(BaseModel):
    engineer_id: int


class TicketCreate(BaseModel):
    title: str
    description: str
    category: Category
    priority: Priority


class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[Category] = None
    priority: Optional[Priority] = None
    status: Optional[TicketStatus] = None


class TicketResponse(BaseModel):
    id: int
    title: str
    description: str
    category: Category
    priority: Priority
    status: TicketStatus
    approval_status: ApprovalStatus
    created_by: int
    assigned_to: Optional[str]
    created_at: datetime
    first_responded_at: Optional[datetime]
    response_sla_deadline: datetime
    resolution_sla_deadline: datetime
    response_sla_status: str
    resolution_sla_status: str

    model_config = {"from_attributes": True}


class DashboardResponse(BaseModel):
    total_tickets: int
    pending_approval: int
    approved: int
    in_progress: int
    resolved: int
    response_sla_breached: int
    resolution_sla_breached: int
