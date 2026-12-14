from fastapi.testclient import TestClient

from app.main import app


EXPECTED_DOMAIN_PATHS = [
    "/api/v1/membership-plans/",
    "/api/v1/memberships/",
    "/api/v1/trainer-assignments/",
    "/api/v1/workouts/",
    "/api/v1/diets/",
    "/api/v1/progress/",
    "/api/v1/notifications/",
    "/api/v1/email-logs/",
]

DOMAIN_REQUEST_SCHEMAS = [
    "MembershipPlanCreate",
    "MembershipPlanUpdate",
    "MembershipCreate",
    "MembershipRenew",
    "TrainerAssignmentCreate",
    "WorkoutPlanCreate",
    "WorkoutExerciseCreate",
    "DietPlanCreate",
    "DietMealCreate",
    "ProgressLogCreate",
    "NotificationCreate",
    "EmailSendRequest",
]


def test_openapi_schema_mounts_all_domains_and_never_accepts_client_gym_id(
    client: TestClient,
) -> None:
    resp = client.get("/api/v1/openapi.json")
    assert resp.status_code == 200
    spec = app.openapi()

    paths = spec["paths"]
    for expected in EXPECTED_DOMAIN_PATHS:
        assert expected in paths, f"Missing OpenAPI route: {expected}"

    schemas = spec["components"]["schemas"]
    for schema_name in DOMAIN_REQUEST_SCHEMAS:
        assert schema_name in schemas, f"Missing request schema: {schema_name}"
        props = schemas[schema_name].get("properties", {})
        assert "gym_id" not in props, (
            f"Security violation: request schema {schema_name} must not accept client gym_id"
        )
