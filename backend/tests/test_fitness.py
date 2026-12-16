from datetime import datetime, timezone
from decimal import Decimal

from fastapi.testclient import TestClient

from tests.conftest import make_auth_headers


def test_workouts_diets_trainer_assignment_and_customer_ownership(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    admin_b = make_auth_headers(seed_tenants["admin_b"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    customer_b = make_auth_headers(seed_tenants["customer_user_b"])
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    # Unassigned trainer cannot create or read workout/diet plans for member_a
    unassigned_w = client.post(
        "/api/v1/workouts/",
        headers=trainer_a,
        json={"member_id": member_a.id, "title": "Push Pull Legs"},
    )
    assert unassigned_w.status_code == 403

    unassigned_d = client.post(
        "/api/v1/diets/",
        headers=trainer_a,
        json={"member_id": member_a.id, "title": "Lean Bulk"},
    )
    assert unassigned_d.status_code == 403

    # Assign trainer_a to member_a
    assign = client.post(
        "/api/v1/trainer-assignments/",
        headers=admin_a,
        json={"trainer_id": seed_tenants["trainer_a"].id, "member_id": member_a.id},
    ).json()

    # Cross-gym member rejected (404)
    assert (
        client.post(
            "/api/v1/workouts/",
            headers=admin_a,
            json={"member_id": member_b.id, "title": "Cross Gym"},
        ).status_code
        == 404
    )

    # Assigned trainer creates workout plan with exercises
    workout = client.post(
        "/api/v1/workouts/",
        headers=trainer_a,
        json={
            "member_id": member_a.id,
            "title": "Strength Split",
            "goal": "Hypertrophy",
            "exercises": [
                {
                    "exercise_name": "Bench Press",
                    "day_of_week": "Monday",
                    "sets": 4,
                    "reps": "8-10",
                    "rest_seconds": 90,
                    "sort_order": 1,
                }
            ],
        },
    )
    assert workout.status_code == 201
    w_data = workout.json()
    assert w_data["trainer_id"] == seed_tenants["trainer_a"].id
    assert len(w_data["exercises"]) == 1

    # Add and delete exercise on workout plan
    added_ex = client.post(
        f"/api/v1/workouts/{w_data['id']}/exercises",
        headers=trainer_a,
        json={"exercise_name": "Incline Press", "sets": 3, "reps": "10-12"},
    )
    assert added_ex.status_code == 201
    assert (
        client.delete(
            f"/api/v1/workouts/{w_data['id']}/exercises/{added_ex.json()['id']}",
            headers=trainer_a,
        ).status_code
        == 204
    )

    # Assigned trainer creates diet plan with meals
    diet = client.post(
        "/api/v1/diets/",
        headers=trainer_a,
        json={
            "member_id": member_a.id,
            "title": "High Protein 2400",
            "daily_calories": 2400,
            "meals": [
                {
                    "meal_name": "Breakfast",
                    "meal_time": "08:00",
                    "calories": 600,
                    "protein_grams": "40.50",
                    "carbs_grams": "65.00",
                    "fat_grams": "18.00",
                    "foods": "Oats, eggs, berries",
                }
            ],
        },
    )
    assert diet.status_code == 201
    d_data = diet.json()
    assert Decimal(str(d_data["meals"][0]["protein_grams"])) == Decimal("40.50")

    # Customer A can read own plans, cannot mutate plans, Customer B/Admin B cannot access
    assert client.get("/api/v1/workouts/", headers=customer_a).status_code == 200
    assert len(client.get("/api/v1/diets/", headers=customer_a).json()) == 1
    assert (
        client.post(
            "/api/v1/workouts/",
            headers=customer_a,
            json={"member_id": member_a.id, "title": "Self Plan"},
        ).status_code
        == 403
    )
    assert client.get(f"/api/v1/workouts/{w_data['id']}", headers=customer_b).status_code == 404
    assert client.get(f"/api/v1/diets/{d_data['id']}", headers=admin_b).status_code == 404

    # Deactivating assignment immediately revokes trainer's access
    client.post(f"/api/v1/trainer-assignments/{assign['id']}/deactivate", headers=admin_a)
    assert (
        client.get(f"/api/v1/workouts/{w_data['id']}", headers=trainer_a).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/v1/diets/{d_data['id']}",
            headers=trainer_a,
            json={"title": "Blocked Update"},
        ).status_code
        == 403
    )


def test_progress_logs_validation_and_access_control(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    customer_b = make_auth_headers(seed_tenants["customer_user_b"])
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    # Invalid weight rejected
    assert (
        client.post(
            "/api/v1/progress/",
            headers=customer_a,
            json={"member_id": member_a.id, "weight_kg": "-5.0"},
        ).status_code
        == 422
    )

    # Customer A logs own progress without supplying member_id (server derives self)
    self_omitted = client.post(
        "/api/v1/progress/",
        headers=customer_a,
        json={"weight_kg": "75.00", "notes": "Omitted member_id"},
    )
    assert self_omitted.status_code == 201
    assert self_omitted.json()["member_id"] == member_a.id

    # Admin omitting member_id is rejected with 400
    assert (
        client.post(
            "/api/v1/progress/",
            headers=admin_a,
            json={"weight_kg": "75.00"},
        ).status_code
        == 400
    )

    # Customer A logs own progress; cannot log for another member
    own_log = client.post(
        "/api/v1/progress/",
        headers=customer_a,
        json={
            "member_id": member_a.id,
            "logged_at": datetime.now(timezone.utc).isoformat(),
            "weight_kg": "74.50",
            "body_fat_pct": "16.20",
            "waist_cm": "81.00",
        },
    )
    assert own_log.status_code == 201
    assert Decimal(str(own_log.json()["weight_kg"])) == Decimal("74.50")

    assert (
        client.post(
            "/api/v1/progress/",
            headers=customer_a,
            json={"member_id": member_b.id, "weight_kg": "70.00"},
        ).status_code
        == 404
    )
    assert (
        client.get(
            f"/api/v1/progress/?member_id={member_a.id}", headers=customer_b
        ).status_code
        == 404
    )

    # Unassigned trainer cannot view or log progress; assigned trainer can
    assert client.get("/api/v1/progress/", headers=trainer_a).json() == []
    assert (
        client.post(
            "/api/v1/progress/",
            headers=trainer_a,
            json={"member_id": member_a.id, "weight_kg": "74.00"},
        ).status_code
        == 403
    )

    client.post(
        "/api/v1/trainer-assignments/",
        headers=admin_a,
        json={"trainer_id": seed_tenants["trainer_a"].id, "member_id": member_a.id},
    )
    trainer_log = client.post(
        "/api/v1/progress/",
        headers=trainer_a,
        json={"member_id": member_a.id, "weight_kg": "73.80"},
    )
    assert trainer_log.status_code == 201
    assert len(client.get("/api/v1/progress/", headers=trainer_a).json()) == 3
