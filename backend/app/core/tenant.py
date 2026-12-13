"""Tenant isolation helpers.

Every gym-scoped table has a ``gym_id`` column. These helpers enforce that
queries always filter by the authenticated user's gym — never by a
frontend-supplied ``gym_id``.

Usage in a service/CRUD layer::

    from app.core.tenant import filter_by_gym, get_user_gym_id

    gym_id = get_user_gym_id(current_user)
    members = db.query(Member).filter(filter_by_gym(Member, gym_id)).all()
"""

from typing import TypeVar

from sqlalchemy.orm import Query

from app.models.user import User

ModelType = TypeVar("ModelType")


def get_user_gym_id(current_user: User) -> int | None:
    """Return the gym_id to use for tenant-scoped queries.

    - SUPER_ADMIN: returns None (no tenant filter — platform-wide access).
    - All other roles: returns ``current_user.gym_id``.
    """
    if current_user.is_super_admin:
        return None
    return current_user.gym_id


def filter_by_gym(model: type[ModelType], gym_id: int | None):
    """Return a SQLAlchemy filter expression that scopes a query to a gym.

    - If ``gym_id`` is None (SUPER_ADMIN), returns a filter that matches all
      rows (no tenant restriction).
    - Otherwise returns ``model.gym_id == gym_id``.

    This is the canonical way to enforce tenant isolation at the query level.
    Always combine this with the gym_id from ``get_user_gym_id(current_user)``,
    never from request body or query parameters.
    """
    if not hasattr(model, "gym_id"):
        raise TypeError(
            f"{model.__name__} has no 'gym_id' column — filter_by_gym is for "
            "tenant-scoped tables (User, Member, Trainer, …), not the Gym root."
        )
    if gym_id is None:
        # SUPER_ADMIN: no tenant restriction
        return model.gym_id.isnot(None)  # matches all rows that have a gym
    return model.gym_id == gym_id


def validate_gym_ownership(current_user: User, target_gym_id: int | None) -> None:
    """Raise 403 if a non-super-admin user tries to access another gym's data.

    - SUPER_ADMIN: always allowed.
    - All other roles: ``target_gym_id`` must equal ``current_user.gym_id``.
    """
    from fastapi import HTTPException, status

    if current_user.is_super_admin:
        return

    if target_gym_id is not None and target_gym_id != current_user.gym_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot access another gym's data",
        )