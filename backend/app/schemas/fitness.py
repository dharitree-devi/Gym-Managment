from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class WorkoutExerciseCreate(BaseModel):
    exercise_name: str = Field(..., min_length=1, max_length=150)
    day_of_week: str | None = Field(default=None, max_length=30)
    sets: int = Field(..., gt=0, le=50)
    reps: str = Field(..., min_length=1, max_length=50)
    rest_seconds: int | None = Field(default=None, ge=0, le=3600)
    notes: str | None = Field(default=None, max_length=1000)
    sort_order: int = Field(default=0, ge=0)


class WorkoutExerciseOut(WorkoutExerciseCreate):
    id: int
    gym_id: int
    workout_plan_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WorkoutPlanCreate(BaseModel):
    member_id: int = Field(..., gt=0)
    trainer_id: int | None = Field(default=None, gt=0)
    title: str = Field(..., min_length=1, max_length=150)
    goal: str | None = Field(default=None, max_length=255)
    is_active: bool = True
    exercises: list[WorkoutExerciseCreate] = Field(default_factory=list)


class WorkoutPlanUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    goal: str | None = Field(default=None, max_length=255)
    is_active: bool | None = None


class WorkoutPlanOut(BaseModel):
    id: int
    gym_id: int
    member_id: int
    trainer_id: int | None
    title: str
    goal: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    exercises: list[WorkoutExerciseOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class DietMealCreate(BaseModel):
    meal_name: str = Field(..., min_length=1, max_length=120)
    meal_time: str | None = Field(default=None, max_length=50)
    calories: int | None = Field(default=None, ge=0, le=10000)
    protein_grams: Decimal | None = Field(
        default=None, ge=Decimal("0.00"), max_digits=6, decimal_places=2
    )
    carbs_grams: Decimal | None = Field(
        default=None, ge=Decimal("0.00"), max_digits=6, decimal_places=2
    )
    fat_grams: Decimal | None = Field(
        default=None, ge=Decimal("0.00"), max_digits=6, decimal_places=2
    )
    foods: str = Field(..., min_length=1, max_length=2000)
    sort_order: int = Field(default=0, ge=0)


class DietMealOut(DietMealCreate):
    id: int
    gym_id: int
    diet_plan_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DietPlanCreate(BaseModel):
    member_id: int = Field(..., gt=0)
    trainer_id: int | None = Field(default=None, gt=0)
    title: str = Field(..., min_length=1, max_length=150)
    daily_calories: int | None = Field(default=None, gt=0, le=15000)
    notes: str | None = Field(default=None, max_length=2000)
    is_active: bool = True
    meals: list[DietMealCreate] = Field(default_factory=list)


class DietPlanUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    daily_calories: int | None = Field(default=None, gt=0, le=15000)
    notes: str | None = Field(default=None, max_length=2000)
    is_active: bool | None = None


class DietPlanOut(BaseModel):
    id: int
    gym_id: int
    member_id: int
    trainer_id: int | None
    title: str
    daily_calories: int | None
    notes: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    meals: list[DietMealOut] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ProgressLogCreate(BaseModel):
    member_id: int | None = Field(default=None, gt=0)
    logged_at: datetime | None = None
    weight_kg: Decimal = Field(
        ..., gt=Decimal("0.00"), le=Decimal("500.00"), max_digits=5, decimal_places=2
    )
    body_fat_pct: Decimal | None = Field(
        default=None,
        ge=Decimal("1.00"),
        le=Decimal("75.00"),
        max_digits=5,
        decimal_places=2,
    )
    chest_cm: Decimal | None = Field(
        default=None, gt=Decimal("0.00"), max_digits=5, decimal_places=2
    )
    waist_cm: Decimal | None = Field(
        default=None, gt=Decimal("0.00"), max_digits=5, decimal_places=2
    )
    notes: str | None = Field(default=None, max_length=1000)


class ProgressLogOut(BaseModel):
    id: int
    gym_id: int
    member_id: int
    recorded_by_user_id: int | None
    logged_at: datetime
    weight_kg: Decimal
    body_fat_pct: Decimal | None
    chest_cm: Decimal | None
    waist_cm: Decimal | None
    notes: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
