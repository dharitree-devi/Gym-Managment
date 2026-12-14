from datetime import timedelta

from fastapi.testclient import TestClient

from app.api.v1.endpoints.attendance import create_qr_checkin_token
from tests.conftest import make_auth_headers


def test_qr_token_checkin_replay_duplicate_and_checkout(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    admin_b = make_auth_headers(seed_tenants["admin_b"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    member_a = seed_tenants["member_a"]
    gym_a = seed_tenants["gym_a"]

    # Trainer cannot mint QR tokens
    assert (
        client.post(
            "/api/v1/attendance/qr-token",
            headers=trainer_a,
            json={"member_id": member_a.id},
        ).status_code
        == 403
    )

    # Customer A mints own short-lived QR token
    qr_resp = client.post("/api/v1/attendance/qr-token", headers=customer_a, json={})
    assert qr_resp.status_code == 200
    qr_data = qr_resp.json()
    assert qr_data["gym_id"] == gym_a.id
    assert qr_data["member_id"] == member_a.id

    # Cross-gym staff (Admin B) cannot scan Gym A's QR token
    cross_scan = client.post(
        "/api/v1/attendance/check-in",
        headers=admin_b,
        json={"qr_token": qr_data["qr_token"]},
    )
    assert cross_scan.status_code == 403

    # Customer cannot scan their own QR token
    self_scan = client.post(
        "/api/v1/attendance/check-in",
        headers=customer_a,
        json={"qr_token": qr_data["qr_token"]},
    )
    assert self_scan.status_code == 403

    # Tampered token rejected
    tampered = client.post(
        "/api/v1/attendance/check-in",
        headers=trainer_a,
        json={"qr_token": qr_data["qr_token"] + "tamper"},
    )
    assert tampered.status_code == 401

    # Expired QR token rejected
    expired_token, _, _ = create_qr_checkin_token(
        gym_id=gym_a.id,
        member_id=member_a.id,
        expires_delta=timedelta(seconds=-10),
    )
    expired_scan = client.post(
        "/api/v1/attendance/check-in",
        headers=trainer_a,
        json={"qr_token": expired_token},
    )
    assert expired_scan.status_code == 401

    # Valid scan by Trainer A succeeds
    checkin = client.post(
        "/api/v1/attendance/check-in",
        headers=trainer_a,
        json={"qr_token": qr_data["qr_token"], "notes": "Front desk QR"},
    )
    assert checkin.status_code == 201
    att = checkin.json()
    assert att["status"] == "CHECKED_IN"
    assert att["member_id"] == member_a.id
    assert att["token_jti"] == qr_data["jti"]

    # Replay with the exact same QR token rejected (409)
    replay = client.post(
        "/api/v1/attendance/check-in",
        headers=admin_a,
        json={"qr_token": qr_data["qr_token"]},
    )
    assert replay.status_code == 409

    # New QR token while already checked in rejected (duplicate active session protection)
    qr_resp_2 = client.post("/api/v1/attendance/qr-token", headers=customer_a, json={})
    assert qr_resp_2.status_code == 200
    dup_checkin = client.post(
        "/api/v1/attendance/check-in",
        headers=admin_a,
        json={"qr_token": qr_resp_2.json()["qr_token"]},
    )
    assert dup_checkin.status_code == 409

    # Check out closes session; double check-out rejected; subsequent fresh QR succeeds
    checkout = client.post(
        f"/api/v1/attendance/{att['id']}/check-out",
        headers=customer_a,
        json={"notes": "Leaving gym"},
    )
    assert checkout.status_code == 200
    assert checkout.json()["status"] == "CHECKED_OUT"
    assert checkout.json()["check_out_at"] is not None

    assert (
        client.post(
            f"/api/v1/attendance/{att['id']}/check-out", headers=admin_a, json={}
        ).status_code
        == 400
    )

    second_checkin = client.post(
        "/api/v1/attendance/check-in",
        headers=admin_a,
        json={"qr_token": qr_resp_2.json()["qr_token"]},
    )
    assert second_checkin.status_code == 201


def test_attendance_membership_guard_and_role_scoped_history(
    client: TestClient, seed_tenants: dict
) -> None:
    admin_a = make_auth_headers(seed_tenants["admin_a"])
    trainer_a = make_auth_headers(seed_tenants["trainer_user_a"])
    customer_a = make_auth_headers(seed_tenants["customer_user_a"])
    customer_b = make_auth_headers(seed_tenants["customer_user_b"])
    member_a = seed_tenants["member_a"]
    member_b = seed_tenants["member_b"]

    # Create a PENDING membership -> member_a has no ACTIVE membership now
    plan = client.post(
        "/api/v1/membership-plans/",
        headers=admin_a,
        json={"name": "Monthly QR", "price": "50.00", "duration_days": 30},
    ).json()
    sub = client.post(
        "/api/v1/memberships/",
        headers=admin_a,
        json={
            "member_id": member_a.id,
            "plan_id": plan["id"],
            "activate_immediately": False,
        },
    ).json()

    # QR token blocked while membership is only PENDING
    blocked_qr = client.post("/api/v1/attendance/qr-token", headers=customer_a, json={})
    assert blocked_qr.status_code == 403

    # Activate membership directly via memberships API, then generate QR and check in
    act = client.post(
        "/api/v1/memberships/",
        headers=admin_a,
        json={
            "member_id": member_a.id,
            "plan_id": plan["id"],
            "activate_immediately": True,
        },
    )
    assert act.status_code == 201
    qr = client.post("/api/v1/attendance/qr-token", headers=customer_a, json={}).json()
    client.post(
        "/api/v1/attendance/check-in",
        headers=admin_a,
        json={"qr_token": qr["qr_token"]},
    )

    # Trainer A sees nothing before assignment, and sees member_a after active assignment
    assert client.get("/api/v1/attendance/", headers=trainer_a).json() == []
    assert (
        client.get(
            f"/api/v1/attendance/?member_id={member_a.id}", headers=trainer_a
        ).status_code
        == 403
    )

    assign = client.post(
        "/api/v1/trainer-assignments/",
        headers=admin_a,
        json={"trainer_id": seed_tenants["trainer_a"].id, "member_id": member_a.id},
    )
    assert assign.status_code == 201

    trainer_list = client.get("/api/v1/attendance/", headers=trainer_a)
    assert trainer_list.status_code == 200
    assert len(trainer_list.json()) == 1

    # Customer B cannot see Gym A attendance
    assert client.get("/api/v1/attendance/", headers=customer_b).json() == []
    assert (
        client.get(
            f"/api/v1/attendance/?member_id={member_b.id}", headers=customer_a
        ).status_code
        == 403
    )
