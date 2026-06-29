import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
FROM_EMAIL = os.getenv("FROM_EMAIL", "noreply@devops-ims.com")


class EmailService:
    def _send(self, to_email: str, subject: str, body: str):
        if not SMTP_HOST or not SMTP_USER:
            print(f"\n{'='*60}")
            print("[EMAIL NOTIFICATION — CONSOLE MODE]")
            print(f"To      : {to_email}")
            print(f"Subject : {subject}")
            print(f"Body    : {body}")
            print(f"{'='*60}\n")
            return

        try:
            msg = MIMEMultipart()
            msg["From"] = FROM_EMAIL
            msg["To"] = to_email
            msg["Subject"] = subject
            msg.attach(MIMEText(body, "html"))

            with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
                server.starttls()
                server.login(SMTP_USER, SMTP_PASSWORD)
                server.sendmail(FROM_EMAIL, to_email, msg.as_string())
        except Exception as exc:
            print(f"[EMAIL ERROR] {exc}")
            print(f"[FALLBACK] To: {to_email} | Subject: {subject}")

    def send_ticket_created(self, to_email: str, title: str, ticket_id: int):
        body = (
            f"<h2>Ticket Created Successfully</h2>"
            f"<p>Your ticket is pending approval.</p>"
            f"<p><b>Ticket ID:</b> #{ticket_id}</p>"
            f"<p><b>Title:</b> {title}</p>"
        )
        self._send(to_email, "Ticket Created Successfully", body)

    def send_ticket_approved(
        self, to_email: str, title: str, ticket_id: int, assigned_to: str
    ):
        body = (
            f"<h2>Ticket Approved</h2>"
            f"<p>Your ticket has been approved and assigned.</p>"
            f"<p><b>Ticket ID:</b> #{ticket_id}</p>"
            f"<p><b>Title:</b> {title}</p>"
            f"<p><b>Assigned To:</b> {assigned_to}</p>"
        )
        self._send(to_email, "Ticket Approved", body)

    def send_ticket_rejected(self, to_email: str, title: str, ticket_id: int):
        body = (
            f"<h2>Ticket Rejected</h2>"
            f"<p>Your ticket has been rejected.</p>"
            f"<p><b>Ticket ID:</b> #{ticket_id}</p>"
            f"<p><b>Title:</b> {title}</p>"
        )
        self._send(to_email, "Ticket Rejected", body)


email_service = EmailService()
