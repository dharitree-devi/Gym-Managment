import json
from decimal import Decimal

from fastapi.testclient import TestClient

from app.api.v1.endpoints.payments import sign_webhook_payload
from tests.conftest import make_auth_headers


def test_manual_payment_creation_idempotency_and_membership_activation(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    # Create a plan and a PENDING membership
    plan = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "Silver 30", "price": "75.25", "duration_days": 30},
    ).json()
    pending_sub = client.post(
        "/api/v1/memberships/",
        headers=admin_a,
        json={
            "member_id": member_a.id,
            "plan_id": plan["id"],
            "activate_immediately": False,
        },
    ).json()
    assert pending_sub["status"] == "PENDING"

    # Validation: negative/zero amount or invalid method rejected
    assert (
        client.post(
            "/api/v1/payments/manual",
            headers=admin_a,
            json={
                "member_id": member_a.id,
                "amount": "0.00",
                "payment_method": "CASH",
            },
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/v1/payments/manual",
            headers=admin_a,
            json={
                "member_id": member_a.id,
                "amount": "75.25",
                "payment_method": "ONLINE_SANDBOX",
            },
        ).status_code
        == 422
    )

    # RBAC: Customer and Trainer cannot record manual payments
    assert (
        client.post(
            "/api/v1/payments/manual",
            headers=customer_a,
            json={"member_id": member_a.id, "amount": "75.25", "payment_method": "CASH"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/payments/manual",
            headers=trainer_a,
            json={"member_id": member_a.id, "amount": "75.25", "payment_method": "CASH"},
        ).status_code
        == 403
    )

    # Cross-tenant member rejected
    assert (
        client.post(
            "/api/v1/payments/manual",
            headers=admin_a,
            json={"member_id": member_b.id, "amount": "75.25", "payment_method": "CASH"},
        ).status_code
        == 404
    )

    # Mismatched amount for PENDING membership rejected
    assert (
        client.post(
            "/api/v1/payments/manual",
            headers=admin_a,
            json={
                "member_id": member_a.id,
                "membership_id": pending_sub["id"],
                "amount": "50.00",
                "payment_method": "CASH",
            },
        ).status_code
        == 400
    )

    # Record valid manual payment with idempotency_key
    payload = {
        "member_id": member_a.id,
        "membership_id": pending_sub["id"],
        "amount": "75.25",
        "currency": "usd",
        "payment_method": "UPI",
        "reference_no": "UPI-REF-001",
        "idempotency_key": "manual-pay-001",
    }
    created = client.post("/api/v1/payments/manual", headers=admin_a, json=payload)
    assert created.status_code == 201
    p_data = created.json()
    assert Decimal(str(p_data["amount"])) == Decimal("75.25")
    assert p_data["currency"] == "USD"
    assert p_data["status"] == "PAID"
    assert p_data["payment_source"] == "MANUAL"

    # Linked PENDING membership is now ACTIVE
    updated_sub = client.get(
        f"/api/v1/memberships/{pending_sub['id']}", headers=admin_a
    ).json()
    assert updated_sub["status"] == "ACTIVE"
    assert updated_sub["start_at"] is not None
    assert updated_sub["end_at"] is not None

    # Idempotent replay returns same payment (200 OK) without creating duplicate
    replay = client.post("/api/v1/payments/manual", headers=admin_a, json=payload)
    assert replay.status_code == 200
    assert replay.json()["id"] == p_data["id"]

    # Reusing same idempotency_key with different amount raises 409
    conflict_payload = {**payload, "amount": "80.00"}
    assert (
        client.post(
            "/api/v1/payments/manual", headers=admin_a, json=conflict_payload
        ).status_code
        == 409
    )


def test_payment_visibility_refund_and_cross_tenant_isolation(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    admin_b = make_auth_headers(seed_tenants["admin_b"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    customer_b = make_auth_headers(seed_tenants["customer_user_b"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    pay_a = client.post(
        "/api/v1/payments/manual",
        headers=admin_a,
        json={"member_id": member_a.id, "amount": "40.00", "payment_method": "CASH"},
    ).json()
    pay_b = client.post(
        "/api/v1/payments/manual",
        headers=admin_b,
        json={"member_id": member_b.id, "amount": "60.00", "payment_method": "CARD_POS"},
    ).json()

    # Customer A sees only own payment; Trainer forbidden; Admin A cannot see Gym B payment
    c_list = client.get("/api/v1/payments/", headers=customer_a)
    assert c_list.status_code == 200
    assert [p["id"] for p in c_list.json()] == [pay_a["id"]]

    assert client.get("/api/v1/payments/", headers=trainer_a).status_code == 403
    assert client.get(f"/api/v1/payments/{pay_b['id']}", headers=admin_a).status_code == 404
    assert (
        client.get(f"/api/v1/payments/{pay_a['id']}", headers=customer_b).status_code
        == 404
    )

    # Refund payment and reject double-refund
    refund = client.post(
        f"/api/v1/payments/{pay_a['id']}/refund",
        headers=admin_a,
        json={"reason": "Duplicate counter charge"},
    )
    assert refund.status_code == 200
    assert refund.json()["status"] == "REFUNDED"
    assert refund.json()["refunded_at"] is not None

    assert (
        client.post(
            f"/api/v1/payments/{pay_a['id']}/refund",
            headers=admin_a,
            json={"reason": "Second attempt"},
        ).status_code
        == 400
    )


def test_online_checkout_verified_webhook_and_idempotency(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    plan = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "Platinum Online", "price": "149.99", "duration_days": 90},
    ).json()

    # Trainer cannot initiate checkout; Customer cannot pass another member_id
    assert (
        client.post(
            "/api/v1/payments/online/checkout",
            headers=trainer_a,
            json={"member_id": member_a.id, "plan_id": plan["id"]},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/payments/online/checkout",
            headers=customer_a,
            json={"member_id": member_b.id, "plan_id": plan["id"]},
        ).status_code
        == 403
    )

    # Customer initiates sandbox checkout with server-derived gym_id and price
    checkout = client.post(
        "/api/v1/payments/online/checkout",
        headers=customer_a,
        json={"plan_id": plan["id"], "idempotency_key": "online-chk-1"},
    )
    assert checkout.status_code == 201
    chk = checkout.json()
    assert chk["status"] == "PENDING"
    assert Decimal(str(chk["amount"])) == Decimal("149.99")
    assert chk["gym_id"] == seed_tenants["gym_a"].id

    # Missing or invalid webhook signature rejected (401)
    webhook_body = json.dumps(
        {
            "event_id": "evt_sandbox_001",
            "event_type": "payment.captured",
            "gateway_order_id": chk["gateway_order_id"],
            "gateway_payment_id": "pay_sandbox_001",
            "amount": "149.99",
            "currency": "USD",
        }
    ).encode("utf-8")

    assert (
        client.post(
            "/api/v1/payments/online/webhook",
            content=webhook_body,
            headers={"Content-Type": "application/json"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/payments/online/webhook",
            content=webhook_body,
            headers={
                "Content-Type": "application/json",
                "X-Webhook-Signature": "deadbeef",
            },
        ).status_code
        == 401
    )

    # Tampered amount with valid signature rejected (400)
    tampered_body = json.dumps(
        {
            "event_id": "evt_sandbox_tampered",
            "event_type": "payment.captured",
            "gateway_order_id": chk["gateway_order_id"],
            "gateway_payment_id": "pay_sandbox_tamper",
            "amount": "1.00",
            "currency": "USD",
        }
    ).encode("utf-8")
    assert (
        client.post(
            "/api/v1/payments/online/webhook",
            content=tampered_body,
            headers={
                "Content-Type": "application/json",
                "X-Webhook-Signature": sign_webhook_payload(tampered_body),
            },
        ).status_code
        == 400
    )

    # Valid signed webhook activates membership, marks payment PAID, and notifies user
    valid_sig = sign_webhook_payload(webhook_body)
    processed = client.post(
        "/api/v1/payments/online/webhook",
        content=webhook_body,
        headers={
            "Content-Type": "application/json",
            "X-Webhook-Signature": valid_sig,
        },
    )
    assert processed.status_code == 200
    assert processed.json()["status"] == "processed"
    assert processed.json()["payment_status"] == "PAID"

    # Linked membership is now ACTIVE
    sub = client.get(
        f"/api/v1/memberships/{chk['membership_id']}", headers=customer_a
    ).json()
    assert sub["status"] == "ACTIVE"

    # In-app notification & email log created
    notifs = client.get("/api/v1/notifications/", headers=customer_a).json()
    assert any(n["category"] == "PAYMENT" for n in notifs)
    email_logs = client.get("/api/v1/email-logs/", headers=admin_a).json()
    assert len(email_logs) == 1

    # Duplicate webhook delivery is idempotent (already_processed, no duplicate emails)
    dup_webhook = client.post(
        "/api/v1/payments/online/webhook",
        content=webhook_body,
        headers={
            "Content-Type": "application/json",
            "X-Webhook-Signature": valid_sig,
        },
    )
    assert dup_webhook.status_code == 200
    assert dup_webhook.json()["status"] == "already_processed"
    assert len(client.get("/api/v1/email-logs/", headers=admin_a).json()) == 1


def test_online_webhook_failed_event(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])

    plan = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "FailTest Plan", "price": "35.00", "duration_days": 30},
    ).json()
    chk = client.post(
        "/api/v1/payments/online/checkout",
        headers=customer_a,
        json={"plan_id": plan["id"]},
    ).json()

    fail_body = json.dumps(
        {
            "event_id": "evt_sandbox_fail_001",
            "event_type": "payment.failed",
            "gateway_order_id": chk["gateway_order_id"],
            "amount": "35.00",
            "currency": "USD",
        }
    ).encode("utf-8")
    resp = client.post(
        "/api/v1/payments/online/webhook",
        content=fail_body,
        headers={
            "Content-Type": "application/json",
            "X-Webhook-Signature": sign_webhook_payload(fail_body),
        },
    )
    assert resp.status_code == 200
    assert resp.json()["payment_status"] == "FAILED"
    sub = client.get(
        f"/api/v1/memberships/{chk['membership_id']}", headers=customer_a
    ).json()
    assert sub["status"] == "PENDING"
