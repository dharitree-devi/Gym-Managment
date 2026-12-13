from fastapi.testclient import TestClient

from app.core.config import settings
from app.services import notifications as notif_service
from tests.conftest import make_auth_headers


def test_in_app_notifications_and_user_isolation(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    admin_b = make_auth_headers(seed_tenants["admin_b"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    customer_a2 = make_auth_headers(seed_tenants["customer_user_a2"])
    customer_b = make_auth_headers(seed_tenants["customer_user_b"])

    # Non-admin cannot dispatch notifications
    assert (
        client.post(
            "/api/v1/notifications/",
            headers=customer_a,
            json={
                "user_id": seed_tenants["customer_user_a"].id,
                "title": "Blocked",
                "message": "Should fail",
            },
        ).status_code
        == 403
    )

    # Cross-gym target user rejected
    assert (
        client.post(
            "/api/v1/notifications/",
            headers=admin_a,
            json={
                "user_id": seed_tenants["customer_user_b"].id,
                "title": "Cross Gym",
                "message": "Should fail",
            },
        ).status_code
        == 404
    )

    # Admin A sends notification + email log to customer_a
    created = client.post(
        "/api/v1/notifications/",
        headers=admin_a,
        json={
            "user_id": seed_tenants["customer_user_a"].id,
            "title": "Membership Activated",
            "message": "Your Gold plan is active.",
            "category": "MEMBERSHIP",
            "send_email": True,
        },
    )
    assert created.status_code == 201
    notif_id = created.json()["id"]
    assert created.json()["is_read"] is False

    # Customer A sees it; Customer A2 & Customer B do not
    assert len(client.get("/api/v1/notifications/?unread_only=true", headers=customer_a).json()) == 1
    assert client.get("/api/v1/notifications/", headers=customer_a2).json() == []
    assert client.get("/api/v1/notifications/", headers=customer_b).json() == []

    # Same-gym another user cannot mark Customer A's notification read (403); Admin B gets 404
    assert (
        client.post(
            f"/api/v1/notifications/{notif_id}/read", headers=customer_a2
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/v1/notifications/{notif_id}/read", headers=admin_b
        ).status_code
        == 404
    )

    # Customer A marks it read
    read_resp = client.post(
        f"/api/v1/notifications/{notif_id}/read", headers=customer_a
    )
    assert read_resp.status_code == 200
    assert read_resp.json()["is_read"] is True
    assert read_resp.json()["read_at"] is not None
    assert client.get("/api/v1/notifications/?unread_only=true", headers=customer_a).json() == []

    # Send two more notifications and mark all read
    for idx in range(2):
        client.post(
            "/api/v1/notifications/",
            headers=admin_a,
            json={
                "user_id": seed_tenants["customer_user_a"].id,
                "title": f"Alert {idx}",
                "message": "Body",
            },
        )
    read_all = client.post("/api/v1/notifications/read-all", headers=customer_a)
    assert read_all.status_code == 200
    assert read_all.json()["updated_count"] == 2

    # Email log was created in Gym A and invisible to Gym B and non-admins
    logs_a = client.get("/api/v1/email-logs/", headers=admin_a)
    assert logs_a.status_code == 200
    assert len(logs_a.json()) == 1
    assert logs_a.json()[0]["status"] == "LOGGED"
    assert logs_a.json()[0]["recipient_email"] == seed_tenants["customer_user_a"].email
    assert client.get("/api/v1/email-logs/", headers=admin_b).json() == []
    assert client.get("/api/v1/email-logs/", headers=customer_a).status_code == 403


def test_email_service_smtp_failure_is_logged_safely(
    client: TestClient, seed_tenants: dict, monkeypatch
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    monkeypatch.setattr(settings, "EMAIL_PROVIDER", "smtp")

    def _boom(*_args, **_kwargs):
        raise ConnectionError("SMTP server unreachable")

    monkeypatch.setattr(notif_service, "_deliver_smtp", _boom)

    resp = client.post(
        "/api/v1/email-logs/send",
        headers=admin_a,
        json={
            "recipient_email": "member@example.com",
            "subject": "Payment Receipt",
            "body": "Receipt attached.",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["provider"] == "SMTP"
    assert data["status"] == "FAILED"
    assert "SMTP server unreachable" in data["error_message"]
