from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from tests.conftest import make_auth_headers


def test_health_check(client: TestClient) -> None:
    response = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_auth_login_refresh_rotation_and_logout(
    client: TestClient, seed_tenants: dict
) -> None:
    # Wrong password rejected
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "admin.a@jovix.test", "password": "WrongPassword!"},
    )
    assert bad.status_code == 401

    # Valid login returns access + refresh token
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin.a@jovix.test", "password": "Password123!"},
    )
    assert login.status_code == 200
    tokens = login.json()
    assert tokens["token_type"] == "bearer"
    assert tokens["access_token"]
    assert tokens["refresh_token"]

    # Refresh rotates token
    refreshed = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert refreshed.status_code == 200
    new_tokens = refreshed.json()
    assert new_tokens["refresh_token"] != tokens["refresh_token"]

    # Reusing the rotated refresh token must fail
    replay = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert replay.status_code == 401

    # Logout revokes the current refresh token
    logout = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": new_tokens["refresh_token"]},
    )
    assert logout.status_code == 200

    after_logout = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": new_tokens["refresh_token"]},
    )
    assert after_logout.status_code == 401


def test_member_tenant_isolation_and_rbac(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a_headers = make_auth_headers(seed_tenants["admin_a"])
    customer_a_headers = make_auth_headers(seed_tenants["customer_user_a"])
    member_b = seed_tenants["member_b"]

    # Admin A sees only Gym A members
    list_resp = client.get("/api/v1/members/", headers=admin_a_headers)
    assert list_resp.status_code == 200
    member_ids = [m["id"] for m in list_resp.json()]
    assert seed_tenants["member_a"].id in member_ids
    assert member_b.id not in member_ids

    # Admin A cannot read Gym B member
    cross_get = client.get(f"/api/v1/members/{member_b.id}", headers=admin_a_headers)
    assert cross_get.status_code == 404

    # Admin A cannot create a member profile for a Gym B customer
    now = datetime.now(timezone.utc)
    cross_create = client.post(
        "/api/v1/members/",
        headers=admin_a_headers,
        json={
            "user_id": seed_tenants["customer_user_b"].id,
            "membership_plan": "Gold",
            "membership_start": now.isoformat(),
            "membership_end": (now + timedelta(days=30)).isoformat(),
        },
    )
    assert cross_create.status_code == 403

    # Customer cannot create a member profile
    forbidden = client.post(
        "/api/v1/members/",
        headers=customer_a_headers,
        json={
            "user_id": seed_tenants["customer_user_a2"].id,
            "membership_plan": "Gold",
            "membership_start": now.isoformat(),
        },
    )
    assert forbidden.status_code == 403
