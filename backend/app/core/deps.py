from typing import Annotated, Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from sqlalchemy.orm import Session, Query

from app.core.config import settings
from app.core.security import decode_token
from app.db.session import SessionLocal, get_db
from app.models.gym import Gym
from app.models.member import Member
from app.models.membership import TrainerAssignment
from app.models.trainer import Trainer
from app.models.user import User, UserRole

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login"
)


def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Session = Depends(get_db),
) -> User:
    """Dependency that resolves the authenticated user from the JWT access token.

    The active gym is derived from ``current_user.gym_id`` server-side — never
    from frontend input. This enforces tenant isolation.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_token(token)
        user_id: str | None = payload.get("sub")
        token_type: str | None = payload.get("type")
        if user_id is None or token_type != "access":
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Inactive user"
        )
    return user


def get_current_gym(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Gym | None:
    """Resolve the active gym from the authenticated user (never frontend input).

    - SUPER_ADMIN has no gym (gym_id is NULL) -> returns None (platform-wide).
    - All other roles return their gym row, or 404 if the gym doesn't exist
      or is inactive.
    """
    if current_user.is_super_admin:
        return None

    gym = db.query(Gym).filter(Gym.id == current_user.gym_id).first()
    if gym is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Gym not found"
        )
    if not gym.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Gym is inactive"
        )
    return gym


def require_role(*allowed_roles: UserRole) -> Callable[[User], User]:
    """Factory that returns a dependency restricting access to the given roles.

    Usage in a route:
        @router.get("/admin-only", dependencies=[Depends(require_role(UserRole.GYM_ADMIN))])
    """
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return current_user
    return role_checker


# Convenience dependencies for common role checks
require_super_admin = require_role(UserRole.SUPER_ADMIN)
require_gym_admin = require_role(UserRole.GYM_ADMIN)
require_trainer = require_role(UserRole.TRAINER)
require_customer = require_role(UserRole.CUSTOMER)
require_gym_staff = require_role(UserRole.GYM_ADMIN, UserRole.TRAINER)


def validate_gym_ownership(
    current_user: User = Depends(get_current_user),
    gym_id: int | None = None,
) -> User:
    """Ensure the current user can only access their own gym's data.

    - SUPER_ADMIN: bypass (platform-wide access to any gym).
    - All other roles: ``current_user.gym_id`` must match ``gym_id``.
      If ``gym_id`` is None, the user's own gym_id is used.

    This is the core tenant-isolation check. Never trust ``gym_id`` from
    frontend input — we always compare against the authenticated user's record.
    """
    if current_user.is_super_admin:
        return current_user

    # The active gym is always the user's gym_id (server-side resolved)
    active_gym_id = current_user.gym_id

    if gym_id is not None and gym_id != active_gym_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot access another gym's data",
        )

    return current_user


def require_gym_id(current_user: User = Depends(get_current_user)) -> int:
    """Resolve the non-null gym_id for the authenticated user.

    Rejects platform-level SUPER_ADMIN accounts on gym-scoped write endpoints
    that require an explicit tenant gym_id.
    """
    if current_user.gym_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Gym context is required for this operation",
        )
    return current_user.gym_id


def get_current_member(
    current_user: User = Depends(require_customer),
    db: Session = Depends(get_db),
) -> Member:
    """Resolve the active Member profile for an authenticated CUSTOMER."""
    if current_user.gym_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer must belong to a gym",
        )
    member = (
        db.query(Member)
        .filter(Member.user_id == current_user.id, Member.gym_id == current_user.gym_id)
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member profile not found",
        )
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Member profile is inactive",
        )
    return member


def get_current_trainer(
    current_user: User = Depends(require_trainer),
    db: Session = Depends(get_db),
) -> Trainer:
    """Resolve the active Trainer profile for an authenticated TRAINER."""
    if current_user.gym_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trainer must belong to a gym",
        )
    trainer = (
        db.query(Trainer)
        .filter(Trainer.user_id == current_user.id, Trainer.gym_id == current_user.gym_id)
        .first()
    )
    if not trainer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer profile not found",
        )
    if not trainer.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trainer profile is inactive",
        )
    return trainer


def ensure_active_trainer_assignment(
    db: Session, gym_id: int, trainer_id: int, member_id: int
) -> TrainerAssignment:
    """Verify an active TrainerAssignment exists between trainer and member in gym_id."""
    assignment = (
        db.query(TrainerAssignment)
        .filter(
            TrainerAssignment.gym_id == gym_id,
            TrainerAssignment.trainer_id == trainer_id,
            TrainerAssignment.member_id == member_id,
            TrainerAssignment.is_active.is_(True),
        )
        .first()
    )
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trainer is not actively assigned to this member",
        )
    return assignment