from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core import deps
from app.core.tenant import filter_by_gym
from app.core.time import utcnow
from app.db.session import get_db
from app.models.notification import EmailLog, EmailStatus, Notification
from app.models.user import User
from app.schemas.notification import (
    EmailLogOut,
    EmailSendRequest,
    NotificationCreate,
    NotificationOut,
)
from app.services.notifications import create_in_app_notification, send_and_log_email

notifications_router = APIRouter()
email_logs_router = APIRouter()


@notifications_router.post(
    "/", response_model=NotificationOut, status_code=status.HTTP_201_CREATED
)
def send_notification(
    notif_in: NotificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin creates an in-app notification (and optional email) for a gym user."""
    gym_id = deps.require_gym_id(current_user)
    target_user = (
        db.query(User)
        .filter(filter_by_gym(User, gym_id), User.id == notif_in.user_id)
        .first()
    )
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Target user not found"
        )

    notification = create_in_app_notification(
        db,
        gym_id=gym_id,
        user_id=target_user.id,
        title=notif_in.title,
        message=notif_in.message,
        category=notif_in.category.value,
    )
    if notif_in.send_email:
        send_and_log_email(
            db,
            gym_id=gym_id,
            recipient_user_id=target_user.id,
            recipient_email=target_user.email,
            subject=notif_in.title,
            body=notif_in.message,
        )

    db.commit()
    db.refresh(notification)
    return notification


@notifications_router.get("/", response_model=list[NotificationOut])
def list_my_notifications(
    unread_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List in-app notifications belonging to the authenticated user."""
    gym_id = deps.require_gym_id(current_user)
    query = db.query(Notification).filter(
        Notification.gym_id == gym_id,
        Notification.user_id == current_user.id,
    )
    if unread_only:
        query = query.filter(Notification.is_read.is_(False))
    return query.order_by(Notification.created_at.desc(), Notification.id.desc()).all()


@notifications_router.post("/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Mark a single in-app notification as read (owner only)."""
    gym_id = deps.require_gym_id(current_user)
    notification = (
        db.query(Notification)
        .filter(
            filter_by_gym(Notification, gym_id),
            Notification.id == notification_id,
        )
        .first()
    )
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found"
        )
    if notification.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify another user's notification",
        )

    if not notification.is_read:
        notification.is_read = True
        notification.read_at = utcnow()
        db.add(notification)
        db.commit()
        db.refresh(notification)
    return notification


@notifications_router.post("/read-all", response_model=dict)
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Mark all unread notifications for the authenticated user as read."""
    gym_id = deps.require_gym_id(current_user)
    unread = (
        db.query(Notification)
        .filter(
            Notification.gym_id == gym_id,
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
        )
        .all()
    )
    now = utcnow()
    for item in unread:
        item.is_read = True
        item.read_at = now
        db.add(item)
    db.commit()
    return {"updated_count": len(unread)}


@email_logs_router.get("/", response_model=list[EmailLogOut])
def list_email_logs(
    status_filter: EmailStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin views outgoing email logs for their own gym."""
    gym_id = deps.require_gym_id(current_user)
    query = db.query(EmailLog).filter(filter_by_gym(EmailLog, gym_id))
    if status_filter is not None:
        query = query.filter(EmailLog.status == status_filter.value)
    return query.order_by(EmailLog.sent_at.desc(), EmailLog.id.desc()).all()


@email_logs_router.post(
    "/send", response_model=EmailLogOut, status_code=status.HTTP_201_CREATED
)
def send_gym_email(
    email_in: EmailSendRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin dispatches and logs an email within their gym scope."""
    gym_id = deps.require_gym_id(current_user)
    log_entry = send_and_log_email(
        db,
        gym_id=gym_id,
        recipient_email=str(email_in.recipient_email),
        subject=email_in.subject,
        body=email_in.body,
    )
    db.commit()
    db.refresh(log_entry)
    return log_entry
