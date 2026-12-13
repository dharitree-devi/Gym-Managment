from typing import Any
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core import deps
from app.core.config import settings
from app.core.storage import get_storage
from app.core.tenant import get_user_gym_id
from app.db.session import get_db
from app.models.gym import Gym
from app.models.user import User, UserRole
from app.schemas.gym import GymCreate, GymOut, GymUpdate

router = APIRouter()


def _is_super_admin(current_user: User) -> None:
    if not current_user.is_super_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Super Admin can perform this action",
        )


@router.post("/", response_model=GymOut, status_code=status.HTTP_201_CREATED)
def create_gym(
    gym_in: GymCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_super_admin),
) -> Any:
    """Super Admin creates a new gym."""
    existing = db.query(Gym).filter(Gym.name == gym_in.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A gym with this name already exists",
        )

    gym = Gym(**gym_in.model_dump())
    db.add(gym)
    db.commit()
    db.refresh(gym)
    return gym


@router.get("/me", response_model=GymOut)
def get_my_gym(
    current_user: User = Depends(deps.get_current_user),
    db: Session = Depends(get_db),
) -> Any:
    """Get the authenticated user's gym profile.

    - Gym Admin / Trainer / Customer: returns their own gym.
    - Super Admin: returns 404 (no gym of their own).
    """
    if current_user.is_super_admin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Super Admin has no associated gym",
        )

    gym_id = get_user_gym_id(current_user)
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Gym not found"
        )
    return gym


@router.put("/me", response_model=GymOut)
def update_my_gym(
    gym_in: GymUpdate,
    current_user: User = Depends(deps.get_current_user),
    db: Session = Depends(get_db),
) -> Any:
    """Gym Admin updates their own gym profile."""
    if current_user.is_super_admin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Super Admin has no associated gym",
        )

    gym_id = get_user_gym_id(current_user)
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Gym not found"
        )

    update_data = gym_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(gym, field, value)

    db.add(gym)
    db.commit()
    db.refresh(gym)
    return gym


@router.post("/me/logo", response_model=GymOut)
def upload_logo(
    file: UploadFile = File(...),
    current_user: User = Depends(deps.require_gym_admin),
    db: Session = Depends(get_db),
) -> Any:
    """Upload a gym logo. Validates image type and size.

    Stores logo_url and logo_storage_key in the gym record; the image file
    itself goes to storage (never in a DB text field).
    """
    gym_id = get_user_gym_id(current_user)
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Gym not found"
        )

    storage = get_storage()
    storage_key, public_url = storage.save(file, gym_id)

    # Delete old logo file if one exists
    if gym.logo_storage_key:
        storage.delete(gym.logo_storage_key)

    gym.logo_url = public_url
    gym.logo_storage_key = storage_key
    db.add(gym)
    db.commit()
    db.refresh(gym)
    return gym


@router.get("/me/logo")
def get_logo_url(
    current_user: User = Depends(deps.get_current_user),
    db: Session = Depends(get_db),
) -> Any:
    """Return the gym's logo URL and storage key."""
    if current_user.is_super_admin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Super Admin has no associated gym",
        )

    gym_id = get_user_gym_id(current_user)
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Gym not found"
        )

    return {
        "logo_url": gym.logo_url,
        "logo_storage_key": gym.logo_storage_key,
    }


@router.post("/{gym_id}/admins", response_model=dict, status_code=status.HTTP_201_CREATED)
def create_gym_admin(
    gym_id: int,
    user_in: Any,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_super_admin),
) -> Any:
    """Super Admin creates the initial Gym Admin account for a gym."""
    from app.schemas.user import UserCreate
    from app.core.security import get_password_hash

    # Validate the target gym exists
    gym = db.query(Gym).filter(Gym.id == gym_id).first()
    if not gym:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Gym not found"
        )

    # Parse and validate input
    try:
        data = UserCreate(**user_in) if not isinstance(user_in, UserCreate) else user_in
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid user data",
        )

    # Force role = GYM_ADMIN and gym_id = target gym
    if data.email and db.query(User).filter(User.email == data.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    admin = User(
        email=data.email,
        hashed_password=get_password_hash(data.password),
        full_name=data.full_name,
        phone=data.phone,
        role=UserRole.GYM_ADMIN,
        gym_id=gym_id,
        is_active=True,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return {"id": admin.id, "email": admin.email, "role": admin.role, "gym_id": admin.gym_id}