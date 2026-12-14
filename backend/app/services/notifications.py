import logging
import smtplib
from email.message import EmailMessage

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.time import utcnow
from app.models.notification import (
    EmailLog,
    EmailStatus,
    Notification,
    NotificationCategory,
)

logger = logging.getLogger("app.email")


def create_in_app_notification(
    db: Session,
    *,
    gym_id: int,
    user_id: int,
    title: str,
    message: str,
    category: str = NotificationCategory.SYSTEM.value,
) -> Notification:
    """Create a gym-scoped in-app notification for a user."""
    notification = Notification(
        gym_id=gym_id,
        user_id=user_id,
        title=title.strip(),
        message=message.strip(),
        category=category,
        is_read=False,
    )
    db.add(notification)
    return notification


def _deliver_smtp(recipient_email: str, subject: str, body: str) -> None:
    if not settings.SMTP_HOST:
        raise RuntimeError("SMTP_HOST is not configured")

    msg = EmailMessage()
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = recipient_email
    msg["Subject"] = subject
    msg.set_content(body)

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
        if settings.SMTP_USE_TLS:
            server.starttls()
        if settings.SMTP_USER and settings.SMTP_PASSWORD:
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(msg)


def send_and_log_email(
    db: Session,
    *,
    gym_id: int,
    recipient_email: str,
    subject: str,
    body: str,
    recipient_user_id: int | None = None,
) -> EmailLog:
    """Send (or log in dev mode) an email and persist an EmailLog audit record."""
    provider = settings.EMAIL_PROVIDER.strip().lower()
    email_status = EmailStatus.LOGGED.value
    error_message: str | None = None

    if provider == "smtp":
        try:
            _deliver_smtp(recipient_email, subject, body)
            email_status = EmailStatus.SENT.value
        except Exception as exc:  # pragma: no cover - captured & logged safely
            email_status = EmailStatus.FAILED.value
            error_message = str(exc)
            logger.exception("SMTP delivery failed for %s", recipient_email)
    else:
        logger.info(
            "Email logged [gym_id=%s to=%s subject=%r]",
            gym_id,
            recipient_email,
            subject,
        )

    log_entry = EmailLog(
        gym_id=gym_id,
        recipient_user_id=recipient_user_id,
        recipient_email=recipient_email,
        subject=subject.strip(),
        body=body,
        provider=provider.upper(),
        status=email_status,
        error_message=error_message,
        sent_at=utcnow(),
    )
    db.add(log_entry)
    return log_entry
