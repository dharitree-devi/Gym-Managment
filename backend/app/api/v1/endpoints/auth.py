from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core import deps
from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.models.token_blocklist import TokenBlocklist
from app.models.user import User
from app.schemas.token import LoginRequest, RefreshRequest, Token

router = APIRouter()


@router.post("/login", response_model=Token)
def login(login_in: LoginRequest, db: Session = Depends(deps.get_db)):
    """Authenticate a user by email and password, return access + refresh tokens."""
    user = db.query(User).filter(User.email == login_in.email).first()
    if not user or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Inactive user"
        )

    access_token = create_access_token(subject=str(user.id))
    refresh_token = create_refresh_token(subject=str(user.id))
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
    }


@router.post("/refresh", response_model=Token)
def refresh_token(
    refresh_in: RefreshRequest, db: Session = Depends(deps.get_db)
):
    """Rotate a refresh token: revoke the old one, issue a new access + refresh pair."""
    try:
        payload = decode_token(refresh_in.refresh_token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token"
        )

    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type"
        )

    user_id = payload.get("sub")
    jti = payload.get("jti")
    exp = payload.get("exp")

    # Reject if already revoked or expired
    now = datetime.now(timezone.utc)
    if exp and datetime.fromtimestamp(exp, tz=timezone.utc) < now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token expired"
        )

    existing = (
        db.query(TokenBlocklist)
        .filter(TokenBlocklist.jti == jti)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token already used or revoked",
        )

    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive"
        )

    # Revoke the old refresh token (rotation)
    revoked = TokenBlocklist(
        jti=jti,
        user_id=user.id,
        expires_at=datetime.fromtimestamp(exp, tz=timezone.utc),
        revoked_at=now,
    )
    db.add(revoked)
    db.commit()

    # Issue new pair
    access_token = create_access_token(subject=str(user.id))
    new_refresh_token = create_refresh_token(subject=str(user.id))
    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
    }


@router.post("/logout")
def logout(
    refresh_in: RefreshRequest, db: Session = Depends(deps.get_db)
):
    """Revoke a refresh token (single-session logout)."""
    try:
        payload = decode_token(refresh_in.refresh_token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token"
        )

    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type"
        )

    jti = payload.get("jti")
    user_id = payload.get("sub")
    exp = payload.get("exp")

    already = (
        db.query(TokenBlocklist)
        .filter(TokenBlocklist.jti == jti)
        .first()
    )
    if not already:
        revoked = TokenBlocklist(
            jti=jti,
            user_id=int(user_id),
            expires_at=datetime.fromtimestamp(exp, tz=timezone.utc),
            revoked_at=datetime.now(timezone.utc),
        )
        db.add(revoked)
        db.commit()

    return {"detail": "Logged out successfully"}


@router.get("/me")
def read_users_me(current_user: User = Depends(deps.get_current_user)):
    """Return the authenticated user's profile."""
    return current_user