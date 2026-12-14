from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.member import Member
from tests.conftest import make_auth_headers


def test_membership_plan_crud_validation_and_tenant_isolation(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    admin_b = make_auth_headers(seed_tenants["admin_b"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])

    # Invalid price / duration rejected
    bad_price = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "Invalid", "price": "-10.00", "duration_days": 30},
    )
    assert bad_price.status_code == 422

    bad_days = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "InvalidDays", "price": "10.00", "duration_days": 0},
    )
    assert bad_days.status_code == 422

    # Customer & Trainer cannot create plans
    assert (
        client.post(
            "/api/v1/membership-plans/",
            headers=customer_a,
            json={"name": "Gold", "price": "49.99", "duration_days": 30},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/membership-plans/",
            headers=trainer_a,
            json={"name": "Gold", "price": "49.99", "duration_days": 30},
        ).status_code
        == 403
    )

    # Admin A creates Gold plan
    plan_a = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={
            "name": "Gold Monthly",
            "description": "Full access",
            "price": "49.99",
            "duration_days": 30,
        },
    )
    assert plan_a.status_code == 201
    plan_a_data = plan_a.json()
    assert Decimal(str(plan_a_data["price"])) == Decimal("49.99")
    assert plan_a_data["gym_id"] == seed_tenants["gym_a"].id

    # Duplicate plan name in Gym A rejected
    dup_a = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "Gold Monthly", "price": "59.99", "duration_days": 30},
    )
    assert dup_a.status_code == 409

    # Same plan name in Gym B is allowed (tenant isolation)
    plan_b = client.post(
        "/api/v1/membership-plans/",
        headers=admin_b,
        json={"name": "Gold Monthly", "price": "79.99", "duration_days": 30},
    )
    assert plan_b.status_code == 201
    plan_b_id = plan_b.json()["id"]

    # Gym A users cannot view or update Gym B plan
    assert (
        client.get(f"/api/v1/membership-plans/{plan_b_id}", headers=admin_a).status_code
        == 404
    )
    assert (
        client.put(
            f"/api/v1/membership-plans/{plan_b_id}",
            headers=admin_a,
            json={"price": "1.00"},
        ).status_code
        == 404
    )

    # Customer A sees only Gym A plans
    list_a = client.get("/api/v1/membership-plans/", headers=customer_a)
    assert list_a.status_code == 200
    assert [p["id"] for p in list_a.json()] == [plan_a_data["id"]]


def test_membership_subscribe_renew_cancel_and_self_ownership(
    client: TestClient, db_session: Session, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    admin_b = make_auth_headers(seed_tenants["admin_b"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    customer_a2_user = seed_tenants["customer_user_a2"]
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    # Second member in Gym A to test same-gym customer self-ownership isolation
    now = datetime.now(timezone.utc)
    member_a2 = Member(
        gym_id=seed_tenants["gym_a"].id,
        user_id=customer_a2_user.id,
        membership_plan="Starter",
        membership_start=now,
        membership_end=now + timedelta(days=15),
        is_active=True,
    )
    db_session.add(member_a2)
    db_session.commit()
    db_session.refresh(member_a2)
    customer_a2 = make_auth_headers(customer_a2_user)

    plan_a_resp = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "Pro 30", "price": "99.50", "duration_days": 30},
    )
    assert plan_a_resp.status_code == 201
    plan_a_id = plan_a_resp.json()["id"]

    plan_b_resp = client.post(
        "/api/v1/membership-plans/",
        headers=admin_b,
        json={"name": "Beta 30", "price": "80.00", "duration_days": 30},
    )
    plan_b_id = plan_b_resp.json()["id"]

    # Cross-tenant member or plan rejected
    assert (
        client.post(
            "/api/v1/memberships/",
            headers=admin_a,
            json={"member_id": member_b.id, "plan_id": plan_a_id},
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/v1/memberships/",
            headers=admin_a,
            json={"member_id": member_a.id, "plan_id": plan_b_id},
        ).status_code
        == 404
    )

    # Admin A activates membership for member_a
    sub = client.post(
        "/api/v1/memberships/",
        headers=admin_a,
        json={"member_id": member_a.id, "plan_id": plan_a_id},
    )
    assert sub.status_code == 201
    sub_data = sub.json()
    assert sub_data["status"] == "ACTIVE"
    assert Decimal(str(sub_data["price_snapshot"])) == Decimal("99.50")

    # Duplicate active membership rejected with 409
    dup_sub = client.post(
        "/api/v1/memberships/",
        headers=admin_a,
        json={"member_id": member_a.id, "plan_id": plan_a_id},
    )
    assert dup_sub.status_code == 409

    # Update plan price; renewal captures new price without altering old snapshot
    client.put(
        f"/api/v1/membership-plans/{plan_a_id}",
        headers=admin_a,
        json={"price": "119.00"},
    )
    renew = client.post(
        f"/api/v1/memberships/{sub_data['id']}/renew",
        headers=admin_a,
        json={"notes": "Early renewal"},
    )
    assert renew.status_code == 200
    renew_data = renew.json()
    assert renew_data["id"] != sub_data["id"]
    assert renew_data["status"] == "ACTIVE"
    assert Decimal(str(renew_data["price_snapshot"])) == Decimal("119.00")

    # Original membership transitioned to RENEWED
    old_get = client.get(f"/api/v1/memberships/{sub_data['id']}", headers=admin_a)
    assert old_get.status_code == 200
    assert old_get.json()["status"] == "RENEWED"

    # Customer self-ownership & Trainer forbidden
    assert client.get("/api/v1/memberships/", headers=trainer_a).status_code == 403
    assert (
        client.get(
            f"/api/v1/memberships/{renew_data['id']}", headers=customer_a2
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/memberships/?member_id={member_a.id}", headers=customer_a2
        ).status_code
        == 403
    )
    own_list = client.get("/api/v1/memberships/", headers=customer_a)
    assert own_list.status_code == 200
    assert len(own_list.json()) == 2

    # Cancel active membership
    cancel = client.post(
        f"/api/v1/memberships/{renew_data['id']}/cancel", headers=admin_a
    )
    assert cancel.status_code == 200
    assert cancel.json()["status"] == "CANCELLED"

    # Cannot renew or re-cancel cancelled membership
    assert (
        client.post(
            f"/api/v1/memberships/{renew_data['id']}/renew",
            headers=admin_a,
            json={},
        ).status_code
        == 400
    )
    assert (
        client.post(
            f"/api/v1/memberships/{renew_data['id']}/cancel", headers=admin_a
        ).status_code
        == 400
    )


def test_trainer_assignment_lifecycle_and_isolation(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    trainer_a_headers = make_auth_headers(seed_tenants["trainer_user_a"])
    customer_a_headers = make_auth_headers(seed_tenants["customer_user_a"])
    trainer_a = seed_tenants["trainer_a"]
    trainer_b = seed_tenants["trainer_b"]
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    # Cross-gym trainer or member rejected
    assert (
        client.post(
            "/api/v1/trainer-assignments/",
            headers=admin_a,
            json={"trainer_id": trainer_b.id, "member_id": member_a.id},
        ).status_code
        == 404
    )
    assert (
        client.post(
            "/api/v1/trainer-assignments/",
            headers=admin_a,
            json={"trainer_id": trainer_a.id, "member_id": member_b.id},
        ).status_code
        == 404
    )

    # Admin A assigns trainer_a to member_a
    created = client.post(
        "/api/v1/trainer-assignments/",
        headers=admin_a,
        json={"trainer_id": trainer_a.id, "member_id": member_a.id},
    )
    assert created.status_code == 201
    assignment_id = created.json()["id"]
    assert created.json()["is_active"] is True

    # Duplicate active assignment rejected
    dup = client.post(
        "/api/v1/trainer-assignments/",
        headers=admin_a,
        json={"trainer_id": trainer_a.id, "member_id": member_a.id},
    )
    assert dup.status_code == 409

    # Trainer and Customer can view only their own assignments
    t_list = client.get("/api/v1/trainer-assignments/", headers=trainer_a_headers)
    assert t_list.status_code == 200
    assert [a["id"] for a in t_list.json()] == [assignment_id]
    assert (
        client.get(
            f"/api/v1/trainer-assignments/?trainer_id={trainer_b.id}",
            headers=trainer_a_headers,
        ).status_code
        == 403
    )

    c_list = client.get("/api/v1/trainer-assignments/", headers=customer_a_headers)
    assert c_list.status_code == 200
    assert [a["id"] for a in c_list.json()] == [assignment_id]

    # Deactivate and re-assign succeeds
    deact = client.post(
        f"/api/v1/trainer-assignments/{assignment_id}/deactivate", headers=admin_a
    )
    assert deact.status_code == 200
    assert deact.json()["is_active"] is False
    assert deact.json()["unassigned_at"] is not None

    assert (
        client.post(
            f"/api/v1/trainer-assignments/{assignment_id}/deactivate", headers=admin_a
        ).status_code
        == 400
    )

    reassigned = client.post(
        "/api/v1/trainer-assignments/",
        headers=admin_a,
        json={"trainer_id": trainer_a.id, "member_id": member_a.id},
    )
    assert reassigned.status_code == 201
