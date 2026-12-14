from datetime import datetime, timedelta
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core import deps
from app.core.config import settings
from app.core.tenant import filter_by_gym
from app.core.time import ensure_utc, utcnow
from app.db.session import get_db
from app.models.attendance import AttendanceRecord, AttendanceStatus
from app.models.member import Member
from app.models.membership import Membership, MembershipStatus, TrainerAssignment
from app.models.user import User, UserRole
from app.schemas.attendance import (
    AttendanceCheckInRequest,
    AttendanceCheckOutRequest,
    AttendanceOut,
    QRTokenOut,
    QRTokenRequest,
)

router = APIRouter()

QR_TOKEN_TYPE = "qr_checkin"


def create_qr_checkin_token(
    gym_id: int, member_id: int, expires_delta: timedelta | None = None
) -> tuple[str, str, datetime]:
    """Mint a short-lived signed gym-scoped QR check-in token."""
    now = utcnow()
    ttl = expires_delta or timedelta(seconds=settings.QR_TOKEN_EXPIRE_SECONDS)
    expires_at = now + ttl
    jti = str(uuid4())
    payload = {
        "sub": str(member_id),
        "type": QR_TOKEN_TYPE,
        "gym_id": gym_id,
        "member_id": member_id,
        "jti": jti,
        "iat": now,
        "exp": expires_at,
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return token, jti, expires_at


def _verify_active_membership(db: Session, gym_id: int, member: Member) -> None:
    """Ensure the member is active and holds an unexpired active membership."""
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Member profile is inactive"
        )

    now = utcnow()
    memberships = (
        db.query(Membership)
        .filter(Membership.gym_id == gym_id, Membership.member_id == member.id)
        .all()
    )
    if memberships:
        has_valid = any(
            m.status == MembershipStatus.ACTIVE.value
            and (m.end_at is None or ensure_utc(m.end_at) > now)
            for m in memberships
        )
        if not has_valid:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Member does not have an active unexpired membership",
            )
        return

    # Fallback for Member profiles created without a Membership row yet
    member_end = ensure_utc(member.membership_end)
    if member_end is not None and member_end <= now:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Member membership has expired",
        )


@router.post("/qr-token", response_model=QRTokenOut)
def generate_qr_token(
    req: QRTokenRequest | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Generate a short-lived gym-scoped QR token for member check-in."""
    gym_id = deps.require_gym_id(current_user)
    requested_member_id = req.member_id if req else None

    if current_user.role == UserRole.CUSTOMER.value:
        member = deps.get_current_member(current_user=current_user, db=db)
        if requested_member_id is not None and requested_member_id != member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only generate QR tokens for themselves",
            )
    elif current_user.role == UserRole.GYM_ADMIN.value:
        if requested_member_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="member_id is required when Gym Admin generates a QR token",
            )
        member = (
            db.query(Member)
            .filter(filter_by_gym(Member, gym_id), Member.id == requested_member_id)
            .first()
        )
        if not member:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Member not found"
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Customers or Gym Admins can generate QR tokens",
        )

    _verify_active_membership(db, gym_id, member)
    token, jti, expires_at = create_qr_checkin_token(gym_id=gym_id, member_id=member.id)
    return QRTokenOut(
        qr_token=token,
        jti=jti,
        gym_id=gym_id,
        member_id=member.id,
        expires_at=expires_at,
    )


@router.post(
    "/check-in", response_model=AttendanceOut, status_code=status.HTTP_201_CREATED
)
def qr_check_in(
    check_in_in: AttendanceCheckInRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Any:
    """Gym staff (GYM_ADMIN or TRAINER) validates a QR token and records check-in."""
    scanner_gym_id = deps.require_gym_id(current_user)

    try:
        payload = jwt.decode(
            check_in_in.qr_token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired QR token",
        )

    if payload.get("type") != QR_TOKEN_TYPE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid QR token type",
        )

    jti = payload.get("jti")
    token_gym_id = payload.get("gym_id")
    member_id = payload.get("member_id")
    if not isinstance(jti, str) or not isinstance(token_gym_id, int) or not isinstance(member_id, int):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Malformed QR token claims",
        )

    if token_gym_id != scanner_gym_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="QR token belongs to another gym",
        )

    member = (
        db.query(Member)
        .filter(filter_by_gym(Member, scanner_gym_id), Member.id == member_id)
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Member not found"
        )

    _verify_active_membership(db, scanner_gym_id, member)

    replayed = (
        db.query(AttendanceRecord)
        .filter(
            AttendanceRecord.gym_id == scanner_gym_id,
            AttendanceRecord.token_jti == jti,
        )
        .first()
    )
    if replayed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="QR token has already been used",
        )

    open_session = (
        db.query(AttendanceRecord)
        .filter(
            AttendanceRecord.gym_id == scanner_gym_id,
            AttendanceRecord.member_id == member.id,
            AttendanceRecord.check_out_at.is_(None),
        )
        .first()
    )
    if open_session:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Member is already checked in; check out before checking in again",
        )

    record = AttendanceRecord(
        gym_id=scanner_gym_id,
        member_id=member.id,
        verified_by_user_id=current_user.id,
        token_jti=jti,
        status=AttendanceStatus.CHECKED_IN.value,
        check_in_at=utcnow(),
        notes=check_in_in.notes,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.post("/{attendance_id}/check-out", response_model=AttendanceOut)
def check_out(
    attendance_id: int,
    check_out_in: AttendanceCheckOutRequest | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Close an open attendance check-in session (gym staff or owning customer)."""
    gym_id = deps.require_gym_id(current_user)
    record = (
        db.query(AttendanceRecord)
        .filter(
            filter_by_gym(AttendanceRecord, gym_id),
            AttendanceRecord.id == attendance_id,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Attendance record not found"
        )

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if record.member_id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only check out their own session",
            )
    elif current_user.role not in (
        UserRole.GYM_ADMIN.value,
        UserRole.TRAINER.value,
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )

    if record.check_out_at is not None or record.status == AttendanceStatus.CHECKED_OUT.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attendance session is already checked out",
        )

    record.check_out_at = utcnow()
    record.status = AttendanceStatus.CHECKED_OUT.value
    if check_out_in and check_out_in.notes:
        record.notes = (
            f"{record.notes}\nCheck-out: {check_out_in.notes}"
            if record.notes
            else check_out_in.notes
        )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.get("/", response_model=list[AttendanceOut])
def list_attendance(
    member_id: int | None = Query(default=None, gt=0),
    active_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List attendance records scoped by gym, active trainer assignment, or self-ownership."""
    gym_id = deps.require_gym_id(current_user)
    query = db.query(AttendanceRecord).filter(filter_by_gym(AttendanceRecord, gym_id))

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if member_id is not None and member_id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only view their own attendance",
            )
        query = query.filter(AttendanceRecord.member_id == current_member.id)
    elif current_user.role == UserRole.TRAINER.value:
        current_trainer = deps.get_current_trainer(current_user=current_user, db=db)
        if member_id is not None:
            deps.ensure_active_trainer_assignment(
                db, gym_id, current_trainer.id, member_id
            )
            query = query.filter(AttendanceRecord.member_id == member_id)
        else:
            assigned_member_ids = [
                row.member_id
                for row in db.query(TrainerAssignment.member_id)
                .filter(
                    TrainerAssignment.gym_id == gym_id,
                    TrainerAssignment.trainer_id == current_trainer.id,
                    TrainerAssignment.is_active.is_(True),
                )
                .all()
            ]
            if not assigned_member_ids:
                return []
            query = query.filter(AttendanceRecord.member_id.in_(assigned_member_ids))
    elif current_user.role == UserRole.GYM_ADMIN.value:
        if member_id is not None:
            query = query.filter(AttendanceRecord.member_id == member_id)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )

    if active_only:
        query = query.filter(AttendanceRecord.check_out_at.is_(None))

    return query.order_by(
        AttendanceRecord.check_in_at.desc(), AttendanceRecord.id.desc()
    ).all()
