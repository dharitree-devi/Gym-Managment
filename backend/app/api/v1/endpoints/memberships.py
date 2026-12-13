from datetime import timedelta
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core import deps
from app.core.tenant import filter_by_gym, get_user_gym_id
from app.core.time import ensure_utc, utcnow
from app.db.session import get_db
from app.models.member import Member
from app.models.membership import (
    Membership,
    MembershipPlan,
    MembershipStatus,
    TrainerAssignment,
)
from app.models.trainer import Trainer
from app.models.user import User, UserRole
from app.schemas.membership import (
    MembershipCreate,
    MembershipOut,
    MembershipPlanCreate,
    MembershipPlanOut,
    MembershipPlanUpdate,
    MembershipRenew,
    TrainerAssignmentCreate,
    TrainerAssignmentOut,
)

plans_router = APIRouter()
memberships_router = APIRouter()
assignments_router = APIRouter()


def _sync_member_summary(member: Member, plan: MembershipPlan, start_at, end_at) -> None:
    """Keep Member's summary fields aligned when a membership activates or renews."""
    member.membership_plan = plan.name
    member.membership_start = start_at
    member.membership_end = end_at


def activate_pending_membership(
    db: Session,
    membership: Membership,
    member: Member,
    plan: MembershipPlan,
    activated_at,
) -> None:
    """Activate a PENDING membership upon payment, chaining smoothly after any active one."""
    now = ensure_utc(activated_at) or utcnow()
    active_existing = (
        db.query(Membership)
        .filter(
            Membership.gym_id == membership.gym_id,
            Membership.member_id == member.id,
            Membership.status == MembershipStatus.ACTIVE.value,
            Membership.id != membership.id,
        )
        .all()
    )

    start_at = now
    for existing in active_existing:
        existing_end = ensure_utc(existing.end_at)
        if existing_end is not None and existing_end <= now:
            existing.status = MembershipStatus.EXPIRED.value
        else:
            existing.status = MembershipStatus.RENEWED.value
            if existing_end is not None and existing_end > start_at:
                start_at = existing_end
        db.add(existing)

    end_at = start_at + timedelta(days=plan.duration_days)
    membership.status = MembershipStatus.ACTIVE.value
    membership.start_at = start_at
    membership.end_at = end_at
    _sync_member_summary(member, plan, start_at, end_at)
    db.add(member)
    db.add(membership)


def _get_gym_member(db: Session, gym_id: int, member_id: int) -> Member:
    member = (
        db.query(Member)
        .filter(filter_by_gym(Member, gym_id), Member.id == member_id)
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Member not found"
        )
    return member


def _get_gym_plan(db: Session, gym_id: int, plan_id: int) -> MembershipPlan:
    plan = (
        db.query(MembershipPlan)
        .filter(filter_by_gym(MembershipPlan, gym_id), MembershipPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Membership plan not found"
        )
    return plan


# ---------------------------------------------------------------------------
# Membership Plans (/api/v1/membership-plans)
# ---------------------------------------------------------------------------


@plans_router.post(
    "/", response_model=MembershipPlanOut, status_code=status.HTTP_201_CREATED
)
def create_membership_plan(
    plan_in: MembershipPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin creates a membership plan in their own gym."""
    gym_id = deps.require_gym_id(current_user)
    normalized_name = plan_in.name.strip()

    existing = (
        db.query(MembershipPlan)
        .filter(
            MembershipPlan.gym_id == gym_id,
            MembershipPlan.name == normalized_name,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A membership plan with this name already exists in your gym",
        )

    plan = MembershipPlan(
        gym_id=gym_id,
        name=normalized_name,
        description=plan_in.description,
        price=plan_in.price,
        duration_days=plan_in.duration_days,
        is_active=plan_in.is_active,
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@plans_router.get("/", response_model=list[MembershipPlanOut])
def list_membership_plans(
    active_only: bool = Query(default=True),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List membership plans scoped to the authenticated user's gym."""
    gym_id = deps.require_gym_id(current_user)
    query = db.query(MembershipPlan).filter(filter_by_gym(MembershipPlan, gym_id))
    if active_only or current_user.role != UserRole.GYM_ADMIN.value:
        query = query.filter(MembershipPlan.is_active.is_(True))
    return query.order_by(MembershipPlan.price.asc(), MembershipPlan.id.asc()).all()


@plans_router.get("/{plan_id}", response_model=MembershipPlanOut)
def get_membership_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Get a single membership plan in the authenticated user's gym."""
    gym_id = deps.require_gym_id(current_user)
    return _get_gym_plan(db, gym_id, plan_id)


@plans_router.put("/{plan_id}", response_model=MembershipPlanOut)
def update_membership_plan(
    plan_id: int,
    plan_in: MembershipPlanUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin updates a membership plan in their own gym."""
    gym_id = deps.require_gym_id(current_user)
    plan = _get_gym_plan(db, gym_id, plan_id)

    update_data = plan_in.model_dump(exclude_unset=True)
    if "name" in update_data and update_data["name"] is not None:
        normalized_name = update_data["name"].strip()
        duplicate = (
            db.query(MembershipPlan)
            .filter(
                MembershipPlan.gym_id == gym_id,
                MembershipPlan.name == normalized_name,
                MembershipPlan.id != plan.id,
            )
            .first()
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A membership plan with this name already exists in your gym",
            )
        update_data["name"] = normalized_name

    for field, value in update_data.items():
        setattr(plan, field, value)

    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


# ---------------------------------------------------------------------------
# Memberships (/api/v1/memberships)
# ---------------------------------------------------------------------------


@memberships_router.post(
    "/", response_model=MembershipOut, status_code=status.HTTP_201_CREATED
)
def create_membership(
    membership_in: MembershipCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin creates a membership subscription for a member in their gym."""
    gym_id = deps.require_gym_id(current_user)
    member = _get_gym_member(db, gym_id, membership_in.member_id)
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Member is inactive"
        )

    plan = _get_gym_plan(db, gym_id, membership_in.plan_id)
    if not plan.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Membership plan is inactive",
        )

    now = utcnow()
    if membership_in.activate_immediately:
        # Expire any stale ACTIVE memberships and block overlapping active ones
        active_existing = (
            db.query(Membership)
            .filter(
                Membership.gym_id == gym_id,
                Membership.member_id == member.id,
                Membership.status == MembershipStatus.ACTIVE.value,
            )
            .all()
        )
        for existing in active_existing:
            existing_end = ensure_utc(existing.end_at)
            if existing_end is not None and existing_end <= now:
                existing.status = MembershipStatus.EXPIRED.value
                db.add(existing)
            else:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Member already has an active membership; use renew instead",
                )

        start_at = ensure_utc(membership_in.start_at) or now
        end_at = start_at + timedelta(days=plan.duration_days)
        status_value = MembershipStatus.ACTIVE.value
        _sync_member_summary(member, plan, start_at, end_at)
        db.add(member)
    else:
        start_at = None
        end_at = None
        status_value = MembershipStatus.PENDING.value

    membership = Membership(
        gym_id=gym_id,
        member_id=member.id,
        plan_id=plan.id,
        status=status_value,
        price_snapshot=plan.price,
        start_at=start_at,
        end_at=end_at,
        notes=membership_in.notes,
    )
    db.add(membership)
    db.commit()
    db.refresh(membership)
    return membership


@memberships_router.get("/", response_model=list[MembershipOut])
def list_memberships(
    member_id: int | None = Query(default=None, gt=0),
    status_filter: MembershipStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List memberships. GYM_ADMIN sees gym-wide; CUSTOMER sees own memberships only."""
    gym_id = deps.require_gym_id(current_user)
    query = db.query(Membership).filter(filter_by_gym(Membership, gym_id))

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if member_id is not None and member_id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only view their own memberships",
            )
        query = query.filter(Membership.member_id == current_member.id)
    elif current_user.role == UserRole.GYM_ADMIN.value:
        if member_id is not None:
            query = query.filter(Membership.member_id == member_id)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )

    if status_filter is not None:
        query = query.filter(Membership.status == status_filter.value)

    return query.order_by(Membership.created_at.desc(), Membership.id.desc()).all()


@memberships_router.get("/{membership_id}", response_model=MembershipOut)
def get_membership(
    membership_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Get a single membership (GYM_ADMIN in gym, or CUSTOMER owning it)."""
    gym_id = deps.require_gym_id(current_user)
    membership = (
        db.query(Membership)
        .filter(filter_by_gym(Membership, gym_id), Membership.id == membership_id)
        .first()
    )
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Membership not found"
        )

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if membership.member_id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only view their own memberships",
            )
    elif current_user.role != UserRole.GYM_ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )

    return membership


@memberships_router.post("/{membership_id}/renew", response_model=MembershipOut)
def renew_membership(
    membership_id: int,
    renew_in: MembershipRenew,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin renews a membership, creating a new ACTIVE period and preserving history."""
    gym_id = deps.require_gym_id(current_user)
    current = (
        db.query(Membership)
        .filter(filter_by_gym(Membership, gym_id), Membership.id == membership_id)
        .first()
    )
    if not current:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Membership not found"
        )
    if current.status == MembershipStatus.CANCELLED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cancelled membership cannot be renewed directly",
        )

    member = _get_gym_member(db, gym_id, current.member_id)
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Member is inactive"
        )

    target_plan_id = renew_in.plan_id or current.plan_id
    plan = _get_gym_plan(db, gym_id, target_plan_id)
    if not plan.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Membership plan is inactive",
        )

    now = utcnow()
    current_end = ensure_utc(current.end_at)
    start_at = current_end if (current_end is not None and current_end > now) else now
    end_at = start_at + timedelta(days=plan.duration_days)

    if current.status == MembershipStatus.ACTIVE.value:
        current.status = MembershipStatus.RENEWED.value
        db.add(current)

    renewed = Membership(
        gym_id=gym_id,
        member_id=member.id,
        plan_id=plan.id,
        status=MembershipStatus.ACTIVE.value,
        price_snapshot=plan.price,
        start_at=start_at,
        end_at=end_at,
        notes=renew_in.notes,
    )
    _sync_member_summary(member, plan, start_at, end_at)
    db.add(member)
    db.add(renewed)
    db.commit()
    db.refresh(renewed)
    return renewed


@memberships_router.post("/{membership_id}/cancel", response_model=MembershipOut)
def cancel_membership(
    membership_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin cancels a PENDING or ACTIVE membership in their gym."""
    gym_id = deps.require_gym_id(current_user)
    membership = (
        db.query(Membership)
        .filter(filter_by_gym(Membership, gym_id), Membership.id == membership_id)
        .first()
    )
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Membership not found"
        )
    if membership.status not in (
        MembershipStatus.PENDING.value,
        MembershipStatus.ACTIVE.value,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel membership with status '{membership.status}'",
        )

    membership.status = MembershipStatus.CANCELLED.value
    db.add(membership)
    db.commit()
    db.refresh(membership)
    return membership


# ---------------------------------------------------------------------------
# Trainer Assignments (/api/v1/trainer-assignments)
# ---------------------------------------------------------------------------


@assignments_router.post(
    "/", response_model=TrainerAssignmentOut, status_code=status.HTTP_201_CREATED
)
def create_trainer_assignment(
    assignment_in: TrainerAssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin assigns an active trainer to an active member within the same gym."""
    gym_id = deps.require_gym_id(current_user)

    trainer = (
        db.query(Trainer)
        .filter(filter_by_gym(Trainer, gym_id), Trainer.id == assignment_in.trainer_id)
        .first()
    )
    if not trainer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trainer not found"
        )
    if not trainer.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Trainer is inactive"
        )

    member = _get_gym_member(db, gym_id, assignment_in.member_id)
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Member is inactive"
        )

    existing = (
        db.query(TrainerAssignment)
        .filter(
            TrainerAssignment.gym_id == gym_id,
            TrainerAssignment.trainer_id == trainer.id,
            TrainerAssignment.member_id == member.id,
            TrainerAssignment.is_active.is_(True),
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Trainer is already actively assigned to this member",
        )

    assignment = TrainerAssignment(
        gym_id=gym_id,
        trainer_id=trainer.id,
        member_id=member.id,
        is_active=True,
        assigned_at=utcnow(),
        notes=assignment_in.notes,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment


@assignments_router.get("/", response_model=list[TrainerAssignmentOut])
def list_trainer_assignments(
    trainer_id: int | None = Query(default=None, gt=0),
    member_id: int | None = Query(default=None, gt=0),
    active_only: bool = Query(default=True),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List trainer-member assignments scoped by gym and role."""
    gym_id = deps.require_gym_id(current_user)
    query = db.query(TrainerAssignment).filter(filter_by_gym(TrainerAssignment, gym_id))

    if current_user.role == UserRole.TRAINER.value:
        current_trainer = deps.get_current_trainer(current_user=current_user, db=db)
        if trainer_id is not None and trainer_id != current_trainer.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Trainers can only view their own assignments",
            )
        query = query.filter(TrainerAssignment.trainer_id == current_trainer.id)
        if member_id is not None:
            query = query.filter(TrainerAssignment.member_id == member_id)
    elif current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if member_id is not None and member_id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only view their own trainer assignments",
            )
        query = query.filter(TrainerAssignment.member_id == current_member.id)
        if trainer_id is not None:
            query = query.filter(TrainerAssignment.trainer_id == trainer_id)
    elif current_user.role == UserRole.GYM_ADMIN.value:
        if trainer_id is not None:
            query = query.filter(TrainerAssignment.trainer_id == trainer_id)
        if member_id is not None:
            query = query.filter(TrainerAssignment.member_id == member_id)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )

    if active_only:
        query = query.filter(TrainerAssignment.is_active.is_(True))

    return query.order_by(TrainerAssignment.assigned_at.desc(), TrainerAssignment.id.desc()).all()


@assignments_router.post(
    "/{assignment_id}/deactivate", response_model=TrainerAssignmentOut
)
def deactivate_trainer_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin deactivates a trainer-member assignment."""
    gym_id = deps.require_gym_id(current_user)
    assignment = (
        db.query(TrainerAssignment)
        .filter(
            filter_by_gym(TrainerAssignment, gym_id),
            TrainerAssignment.id == assignment_id,
        )
        .first()
    )
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Trainer assignment not found"
        )
    if not assignment.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Trainer assignment is already inactive",
        )

    assignment.is_active = False
    assignment.unassigned_at = utcnow()
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment
