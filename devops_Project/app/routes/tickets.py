from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta
from app.database import get_db
from app import models, schemas
from app.auth import get_current_user
from app.email_service import email_service

router = APIRouter(prefix="/tickets", tags=["Tickets"])

RESPONSE_SLA_MINUTES = {
    models.Priority.high: 15,
    models.Priority.medium: 60,
    models.Priority.low: 240,
}

RESOLUTION_SLA_HOURS = {
    models.Priority.high: 1,
    models.Priority.medium: 8,
    models.Priority.low: 24,
}

ENGINEER_ASSIGNMENT = {
    models.Category.infrastructure: "infra_engineer",
    models.Category.application: "app_engineer",
}


def _attach_sla(ticket: models.Ticket) -> models.Ticket:
    now = datetime.utcnow()

    if ticket.first_responded_at is not None:
        ticket.response_sla_status = "MET"
    elif now > ticket.response_sla_deadline:
        ticket.response_sla_status = "BREACHED"
    else:
        ticket.response_sla_status = "ACTIVE"

    if ticket.status == models.TicketStatus.resolved:
        ticket.resolution_sla_status = "MET"
    elif now > ticket.resolution_sla_deadline:
        ticket.resolution_sla_status = "BREACHED"
    else:
        ticket.resolution_sla_status = "ACTIVE"

    return ticket


@router.post("", response_model=schemas.TicketResponse, status_code=status.HTTP_201_CREATED)
def create_ticket(
    ticket_data: schemas.TicketCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    now = datetime.utcnow()
    response_deadline = now + timedelta(minutes=RESPONSE_SLA_MINUTES[ticket_data.priority])
    resolution_deadline = now + timedelta(hours=RESOLUTION_SLA_HOURS[ticket_data.priority])

    ticket = models.Ticket(
        title=ticket_data.title,
        description=ticket_data.description,
        category=ticket_data.category,
        priority=ticket_data.priority,
        status=models.TicketStatus.pending_approval,
        approval_status=models.ApprovalStatus.pending,
        created_by=current_user.id,
        created_at=now,
        response_sla_deadline=response_deadline,
        resolution_sla_deadline=resolution_deadline,
        response_sla_status="ACTIVE",
        resolution_sla_status="ACTIVE",
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    email_service.send_ticket_created(current_user.email, ticket.title, ticket.id)
    return _attach_sla(ticket)


@router.get("", response_model=List[schemas.TicketResponse])
def list_tickets(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    tickets = db.query(models.Ticket).all()
    return [_attach_sla(t) for t in tickets]


@router.get("/engineers", response_model=List[schemas.UserResponse])
def list_engineers_top(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    return db.query(models.User).filter(models.User.role == models.UserRole.engineer).all()


@router.get("/{ticket_id}", response_model=schemas.TicketResponse)
def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return _attach_sla(ticket)


@router.put("/{ticket_id}", response_model=schemas.TicketResponse)
def update_ticket(
    ticket_id: int,
    ticket_data: schemas.TicketUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    for field, value in ticket_data.model_dump(exclude_unset=True).items():
        setattr(ticket, field, value)

    db.commit()
    db.refresh(ticket)
    return _attach_sla(ticket)


@router.delete("/{ticket_id}", status_code=status.HTTP_200_OK)
def delete_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    db.delete(ticket)
    db.commit()
    return {"message": f"Ticket #{ticket_id} deleted successfully"}


@router.post("/{ticket_id}/approve", response_model=schemas.TicketResponse)
def approve_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role != models.UserRole.approver:
        raise HTTPException(status_code=403, detail="Only approvers can approve tickets")

    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if ticket.approval_status != models.ApprovalStatus.pending:
        raise HTTPException(status_code=400, detail="Ticket has already been processed")

    assigned_engineer = ENGINEER_ASSIGNMENT[ticket.category]
    ticket.approval_status = models.ApprovalStatus.approved
    ticket.status = models.TicketStatus.approved
    ticket.assigned_to = assigned_engineer
    if ticket.first_responded_at is None:
        ticket.first_responded_at = datetime.utcnow()

    db.commit()
    db.refresh(ticket)

    creator = db.query(models.User).filter(models.User.id == ticket.created_by).first()
    if creator:
        email_service.send_ticket_approved(
            creator.email, ticket.title, ticket.id, assigned_engineer
        )
    return _attach_sla(ticket)


@router.post("/{ticket_id}/assign", response_model=schemas.TicketResponse)
def assign_ticket(
    ticket_id: int,
    payload: schemas.AssignTicket,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role != models.UserRole.approver:
        raise HTTPException(status_code=403, detail="Only approvers can assign tickets")

    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if ticket.status not in (
        models.TicketStatus.approved,
        models.TicketStatus.assigned,
        models.TicketStatus.in_progress,
    ):
        raise HTTPException(status_code=400, detail="Ticket must be approved before assigning")

    engineer = db.query(models.User).filter(
        models.User.id == payload.engineer_id,
        models.User.role == models.UserRole.engineer,
    ).first()
    if not engineer:
        raise HTTPException(status_code=404, detail="Engineer not found")

    ticket.assigned_to = engineer.name
    ticket.status = models.TicketStatus.assigned
    if ticket.first_responded_at is None:
        ticket.first_responded_at = datetime.utcnow()

    db.commit()
    db.refresh(ticket)
    return _attach_sla(ticket)


@router.post("/{ticket_id}/reject", response_model=schemas.TicketResponse)
def reject_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if current_user.role != models.UserRole.approver:
        raise HTTPException(status_code=403, detail="Only approvers can reject tickets")

    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if ticket.approval_status != models.ApprovalStatus.pending:
        raise HTTPException(status_code=400, detail="Ticket has already been processed")

    ticket.approval_status = models.ApprovalStatus.rejected
    ticket.status = models.TicketStatus.rejected
    if ticket.first_responded_at is None:
        ticket.first_responded_at = datetime.utcnow()

    db.commit()
    db.refresh(ticket)

    creator = db.query(models.User).filter(models.User.id == ticket.created_by).first()
    if creator:
        email_service.send_ticket_rejected(creator.email, ticket.title, ticket.id)
    return _attach_sla(ticket)
