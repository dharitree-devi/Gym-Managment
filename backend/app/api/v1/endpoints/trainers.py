from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core import deps
from app.core.tenant import get_user_gym_id, filter_by_gym
from app.db.session import get_db
from app.models.trainer import Trainer
from app.models.user import User
from app.schemas.trainer import TrainerCreate, TrainerOut, TrainerUpdate

router = APIRouter()


@router.post("/", response_model=TrainerOut, status_code=status.HTTP_201_CREATED)
def create_trainer(
    trainer_in: TrainerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin creates a trainer in their own gym."""
    gym_id = get_user_gym_id(current_user)

    # Verify the user exists and is a TRAINER
    user = db.query(User).filter(User.id == trainer_in.user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
        )
    if user.role != "TRAINER":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User must have TRAINER role to be a trainer",
        )
    # Tenant isolation: the trainer must belong to the same gym
    if user.gym_id != gym_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Trainer does not belong to your gym",
        )

    # Prevent duplicate trainer profile
    existing = db.query(Trainer).filter(Trainer.user_id == trainer_in.user_id).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trainer profile already exists for this user",
        )

    trainer = Trainer(
        gym_id=gym_id,
        **trainer_in.model_dump(),
    )
    db.add(trainer)
    db.commit()
    db.refresh(trainer)
    return trainer


@router.get("/", response_model=list[TrainerOut])
def list_trainers(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """List all trainers in the current user's gym."""
    gym_id = get_user_gym_id(current_user)
    trainers = (
        db.query(Trainer)
        .filter(filter_by_gym(Trainer, gym_id))
        .all()
    )
    return trainers


@router.get("/{trainer_id}", response_model=TrainerOut)
def get_trainer(
    trainer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Get a single trainer by ID (must be in the same gym)."""
    gym_id = get_user_gym_id(current_user)
    trainer = (
        db.query(Trainer)
        .filter(filter_by_gym(Trainer, gym_id))
        .filter(Trainer.id == trainer_id)
        .first()
    )
    if not trainer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trainer not found"
        )
    return trainer


@router.put("/{trainer_id}", response_model=TrainerOut)
def update_trainer(
    trainer_id: int,
    trainer_in: TrainerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Update a trainer (must be in the same gym)."""
    gym_id = get_user_gym_id(current_user)
    trainer = (
        db.query(Trainer)
        .filter(filter_by_gym(Trainer, gym_id))
        .filter(Trainer.id == trainer_id)
        .first()
    )
    if not trainer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trainer not found"
        )

    update_data = trainer_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(trainer, field, value)

    db.add(trainer)
    db.commit()
    db.refresh(trainer)
    return trainer