from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("", response_model=schemas.DashboardResponse)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    now = datetime.utcnow()

    total = db.query(models.Ticket).count()
    pending = db.query(models.Ticket).filter(
        models.Ticket.status == models.TicketStatus.pending_approval
    ).count()
    approved = db.query(models.Ticket).filter(
        models.Ticket.status == models.TicketStatus.approved
    ).count()
    in_progress = db.query(models.Ticket).filter(
        models.Ticket.status == models.TicketStatus.in_progress
    ).count()
    resolved = db.query(models.Ticket).filter(
        models.Ticket.status == models.TicketStatus.resolved
    ).count()
    response_sla_breached = db.query(models.Ticket).filter(
        models.Ticket.response_sla_deadline < now,
        models.Ticket.first_responded_at.is_(None),
    ).count()
    resolution_sla_breached = db.query(models.Ticket).filter(
        models.Ticket.resolution_sla_deadline < now,
        models.Ticket.status != models.TicketStatus.resolved,
    ).count()

    return {
        "total_tickets": total,
        "pending_approval": pending,
        "approved": approved,
        "in_progress": in_progress,
        "resolved": resolved,
        "response_sla_breached": response_sla_breached,
        "resolution_sla_breached": resolution_sla_breached,
    }
