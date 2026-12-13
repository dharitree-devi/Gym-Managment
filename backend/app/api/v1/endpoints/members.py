from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core import deps
from app.core.tenant import get_user_gym_id, filter_by_gym
from app.db.session import get_db
from app.models.member import Member
from app.models.user import User
from app.schemas.member import MemberCreate, MemberOut, MemberUpdate

router = APIRouter()


@router.post("/", response_model=MemberOut, status_code=status.HTTP_201_CREATED)
def create_member(
    member_in: MemberCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin creates a member in their own gym."""
    gym_id = get_user_gym_id(current_user)

    # Verify the user exists and is a CUSTOMER
    user = db.query(User).filter(User.id == member_in.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )
    if user.role != "CUSTOMER":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User must have CUSTOMER role to be a member",
        )
    # Tenant isolation: the customer must belong to the same gym
    if user.gym_id != gym_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Customer does not belong to your gym",
        )

    # Prevent duplicate member profile
    existing = db.query(Member).filter(Member.user_id == member_in.user_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Member profile already exists for this user",
        )

    member = Member(
        gym_id=gym_id,
        **member_in.model_dump(),
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.get("/", response_model=list[MemberOut])
def list_members(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """List all members in the current user's gym."""
    gym_id = get_user_gym_id(current_user)
    members = (
        db.query(Member)
        .filter(filter_by_gym(Member, gym_id))
        .all()
    )
    return members


@router.get("/{member_id}", response_model=MemberOut)
def get_member(
    member_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Get a single member by ID (must be in the same gym)."""
    gym_id = get_user_gym_id(current_user)
    member = (
        db.query(Member)
        .filter(filter_by_gym(Member, gym_id))
        .filter(Member.id == member_id)
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Member not found"
        )
    return member


@router.put("/{member_id}", response_model=MemberOut)
def update_member(
    member_id: int,
    member_in: MemberUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Update a member (must be in the same gym)."""
    gym_id = get_user_gym_id(current_user)
    member = (
        db.query(Member)
        .filter(filter_by_gym(Member, gym_id))
        .filter(Member.id == member_id)
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Member not found"
        )

    update_data = member_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(member, field, value)

    db.add(member)
    db.commit()
    db.refresh(member)
    return member