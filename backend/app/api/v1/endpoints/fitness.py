from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core import deps
from app.core.tenant import filter_by_gym
from app.core.time import ensure_utc, utcnow
from app.db.session import get_db
from app.models.fitness import (
    DietMeal,
    DietPlan,
    ProgressLog,
    WorkoutExercise,
    WorkoutPlan,
)
from app.models.member import Member
from app.models.membership import TrainerAssignment
from app.models.trainer import Trainer
from app.models.user import User, UserRole
from app.schemas.fitness import (
    DietMealCreate,
    DietMealOut,
    DietPlanCreate,
    DietPlanOut,
    DietPlanUpdate,
    ProgressLogCreate,
    ProgressLogOut,
    WorkoutExerciseCreate,
    WorkoutExerciseOut,
    WorkoutPlanCreate,
    WorkoutPlanOut,
    WorkoutPlanUpdate,
)

workouts_router = APIRouter()
diets_router = APIRouter()
progress_router = APIRouter()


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


def _authorize_member_access(
    db: Session,
    current_user: User,
    gym_id: int,
    member_id: int,
    *,
    write: bool,
    allow_customer_write: bool = False,
) -> Member:
    """Enforce gym isolation, active trainer assignment, and customer self-ownership."""
    member = _get_gym_member(db, gym_id, member_id)

    if current_user.role == UserRole.GYM_ADMIN.value:
        return member

    if current_user.role == UserRole.TRAINER.value:
        trainer = deps.get_current_trainer(current_user=current_user, db=db)
        deps.ensure_active_trainer_assignment(db, gym_id, trainer.id, member.id)
        return member

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if member.id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only access their own fitness records",
            )
        if write and not allow_customer_write:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers cannot create or modify trainer-managed plans",
            )
        return member

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
    )


def _scope_member_list_query(
    db: Session,
    query: Any,
    model: type,
    current_user: User,
    gym_id: int,
    member_id: int | None,
) -> tuple[Any, bool]:
    """Scope list queries by role; returns (query, is_empty_shortcut)."""
    if member_id is not None:
        _authorize_member_access(db, current_user, gym_id, member_id, write=False)
        return query.filter(model.member_id == member_id), False

    if current_user.role == UserRole.GYM_ADMIN.value:
        return query, False

    if current_user.role == UserRole.TRAINER.value:
        trainer = deps.get_current_trainer(current_user=current_user, db=db)
        assigned_ids = [
            row.member_id
            for row in db.query(TrainerAssignment.member_id)
            .filter(
                TrainerAssignment.gym_id == gym_id,
                TrainerAssignment.trainer_id == trainer.id,
                TrainerAssignment.is_active.is_(True),
            )
            .all()
        ]
        if not assigned_ids:
            return query, True
        return query.filter(model.member_id.in_(assigned_ids)), False

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        return query.filter(model.member_id == current_member.id), False

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
    )


def _resolve_trainer_id_for_create(
    db: Session,
    current_user: User,
    gym_id: int,
    requested_trainer_id: int | None,
) -> int | None:
    if current_user.role == UserRole.TRAINER.value:
        trainer = deps.get_current_trainer(current_user=current_user, db=db)
        if requested_trainer_id is not None and requested_trainer_id != trainer.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Trainers cannot create plans on behalf of another trainer",
            )
        return trainer.id

    if requested_trainer_id is not None:
        trainer = (
            db.query(Trainer)
            .filter(filter_by_gym(Trainer, gym_id), Trainer.id == requested_trainer_id)
            .first()
        )
        if not trainer:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Trainer not found"
            )
        return trainer.id

    return None


# ---------------------------------------------------------------------------
# Workouts & Exercises (/api/v1/workouts)
# ---------------------------------------------------------------------------


@workouts_router.post(
    "/", response_model=WorkoutPlanOut, status_code=status.HTTP_201_CREATED
)
def create_workout_plan(
    plan_in: WorkoutPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Any:
    """Create a workout plan (with optional exercises) for an authorized gym member."""
    gym_id = deps.require_gym_id(current_user)
    _authorize_member_access(
        db, current_user, gym_id, plan_in.member_id, write=True
    )
    trainer_id = _resolve_trainer_id_for_create(
        db, current_user, gym_id, plan_in.trainer_id
    )

    plan = WorkoutPlan(
        gym_id=gym_id,
        member_id=plan_in.member_id,
        trainer_id=trainer_id,
        title=plan_in.title.strip(),
        goal=plan_in.goal,
        is_active=plan_in.is_active,
    )
    for ex_in in plan_in.exercises:
        plan.exercises.append(
            WorkoutExercise(gym_id=gym_id, **ex_in.model_dump())
        )

    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@workouts_router.get("/", response_model=list[WorkoutPlanOut])
def list_workout_plans(
    member_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List workout plans scoped by gym, active trainer assignment, or self-ownership."""
    gym_id = deps.require_gym_id(current_user)
    base_query = db.query(WorkoutPlan).filter(filter_by_gym(WorkoutPlan, gym_id))
    query, is_empty = _scope_member_list_query(
        db, base_query, WorkoutPlan, current_user, gym_id, member_id
    )
    if is_empty:
        return []
    return query.order_by(WorkoutPlan.created_at.desc(), WorkoutPlan.id.desc()).all()


@workouts_router.get("/{plan_id}", response_model=WorkoutPlanOut)
def get_workout_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Get a single workout plan if authorized for the member."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(WorkoutPlan)
        .filter(filter_by_gym(WorkoutPlan, gym_id), WorkoutPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Workout plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=False)
    return plan


@workouts_router.put("/{plan_id}", response_model=WorkoutPlanOut)
def update_workout_plan(
    plan_id: int,
    plan_in: WorkoutPlanUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Any:
    """Update a workout plan (GYM_ADMIN or actively assigned TRAINER)."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(WorkoutPlan)
        .filter(filter_by_gym(WorkoutPlan, gym_id), WorkoutPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Workout plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=True)

    for field, value in plan_in.model_dump(exclude_unset=True).items():
        setattr(plan, field, value.strip() if field == "title" and value else value)

    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@workouts_router.post(
    "/{plan_id}/exercises",
    response_model=WorkoutExerciseOut,
    status_code=status.HTTP_201_CREATED,
)
def add_workout_exercise(
    plan_id: int,
    exercise_in: WorkoutExerciseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Any:
    """Add an exercise to an existing workout plan."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(WorkoutPlan)
        .filter(filter_by_gym(WorkoutPlan, gym_id), WorkoutPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Workout plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=True)

    exercise = WorkoutExercise(
        gym_id=gym_id, workout_plan_id=plan.id, **exercise_in.model_dump()
    )
    db.add(exercise)
    db.commit()
    db.refresh(exercise)
    return exercise


@workouts_router.delete(
    "/{plan_id}/exercises/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_workout_exercise(
    plan_id: int,
    exercise_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Response:
    """Delete an exercise from a workout plan."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(WorkoutPlan)
        .filter(filter_by_gym(WorkoutPlan, gym_id), WorkoutPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Workout plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=True)

    exercise = (
        db.query(WorkoutExercise)
        .filter(
            WorkoutExercise.gym_id == gym_id,
            WorkoutExercise.workout_plan_id == plan.id,
            WorkoutExercise.id == exercise_id,
        )
        .first()
    )
    if not exercise:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Workout exercise not found"
        )
    db.delete(exercise)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Diet Plans & Meals (/api/v1/diets)
# ---------------------------------------------------------------------------


@diets_router.post(
    "/", response_model=DietPlanOut, status_code=status.HTTP_201_CREATED
)
def create_diet_plan(
    plan_in: DietPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Any:
    """Create a diet plan (with optional meals) for an authorized gym member."""
    gym_id = deps.require_gym_id(current_user)
    _authorize_member_access(
        db, current_user, gym_id, plan_in.member_id, write=True
    )
    trainer_id = _resolve_trainer_id_for_create(
        db, current_user, gym_id, plan_in.trainer_id
    )

    plan = DietPlan(
        gym_id=gym_id,
        member_id=plan_in.member_id,
        trainer_id=trainer_id,
        title=plan_in.title.strip(),
        daily_calories=plan_in.daily_calories,
        notes=plan_in.notes,
        is_active=plan_in.is_active,
    )
    for meal_in in plan_in.meals:
        plan.meals.append(DietMeal(gym_id=gym_id, **meal_in.model_dump()))

    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@diets_router.get("/", response_model=list[DietPlanOut])
def list_diet_plans(
    member_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List diet plans scoped by gym, active trainer assignment, or self-ownership."""
    gym_id = deps.require_gym_id(current_user)
    base_query = db.query(DietPlan).filter(filter_by_gym(DietPlan, gym_id))
    query, is_empty = _scope_member_list_query(
        db, base_query, DietPlan, current_user, gym_id, member_id
    )
    if is_empty:
        return []
    return query.order_by(DietPlan.created_at.desc(), DietPlan.id.desc()).all()


@diets_router.get("/{plan_id}", response_model=DietPlanOut)
def get_diet_plan(
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Get a single diet plan if authorized for the member."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(DietPlan)
        .filter(filter_by_gym(DietPlan, gym_id), DietPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Diet plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=False)
    return plan


@diets_router.put("/{plan_id}", response_model=DietPlanOut)
def update_diet_plan(
    plan_id: int,
    plan_in: DietPlanUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Any:
    """Update a diet plan (GYM_ADMIN or actively assigned TRAINER)."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(DietPlan)
        .filter(filter_by_gym(DietPlan, gym_id), DietPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Diet plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=True)

    for field, value in plan_in.model_dump(exclude_unset=True).items():
        setattr(plan, field, value.strip() if field == "title" and value else value)

    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@diets_router.post(
    "/{plan_id}/meals", response_model=DietMealOut, status_code=status.HTTP_201_CREATED
)
def add_diet_meal(
    plan_id: int,
    meal_in: DietMealCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Any:
    """Add a meal to an existing diet plan."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(DietPlan)
        .filter(filter_by_gym(DietPlan, gym_id), DietPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Diet plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=True)

    meal = DietMeal(gym_id=gym_id, diet_plan_id=plan.id, **meal_in.model_dump())
    db.add(meal)
    db.commit()
    db.refresh(meal)
    return meal


@diets_router.delete(
    "/{plan_id}/meals/{meal_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_diet_meal(
    plan_id: int,
    meal_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_staff),
) -> Response:
    """Delete a meal from a diet plan."""
    gym_id = deps.require_gym_id(current_user)
    plan = (
        db.query(DietPlan)
        .filter(filter_by_gym(DietPlan, gym_id), DietPlan.id == plan_id)
        .first()
    )
    if not plan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Diet plan not found"
        )
    _authorize_member_access(db, current_user, gym_id, plan.member_id, write=True)

    meal = (
        db.query(DietMeal)
        .filter(
            DietMeal.gym_id == gym_id,
            DietMeal.diet_plan_id == plan.id,
            DietMeal.id == meal_id,
        )
        .first()
    )
    if not meal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Diet meal not found"
        )
    db.delete(meal)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Progress Logs (/api/v1/progress)
# ---------------------------------------------------------------------------


@progress_router.post(
    "/", response_model=ProgressLogOut, status_code=status.HTTP_201_CREATED
)
def create_progress_log(
    log_in: ProgressLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Record a progress entry (GYM_ADMIN, assigned TRAINER, or owning CUSTOMER)."""
    gym_id = deps.require_gym_id(current_user)
    if log_in.member_id is None:
        if current_user.role != UserRole.CUSTOMER.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="member_id is required for staff progress entries",
            )
        target_member_id = deps.get_current_member(current_user=current_user, db=db).id
    else:
        target_member_id = log_in.member_id

    _authorize_member_access(
        db,
        current_user,
        gym_id,
        target_member_id,
        write=True,
        allow_customer_write=True,
    )

    entry = ProgressLog(
        gym_id=gym_id,
        member_id=target_member_id,
        recorded_by_user_id=current_user.id,
        logged_at=ensure_utc(log_in.logged_at) or utcnow(),
        weight_kg=log_in.weight_kg,
        body_fat_pct=log_in.body_fat_pct,
        chest_cm=log_in.chest_cm,
        waist_cm=log_in.waist_cm,
        notes=log_in.notes,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@progress_router.get("/", response_model=list[ProgressLogOut])
def list_progress_logs(
    member_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List progress logs scoped by gym, active trainer assignment, or self-ownership."""
    gym_id = deps.require_gym_id(current_user)
    base_query = db.query(ProgressLog).filter(filter_by_gym(ProgressLog, gym_id))
    query, is_empty = _scope_member_list_query(
        db, base_query, ProgressLog, current_user, gym_id, member_id
    )
    if is_empty:
        return []
    return query.order_by(ProgressLog.logged_at.desc(), ProgressLog.id.desc()).all()
