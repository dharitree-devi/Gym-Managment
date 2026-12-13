# Jovix Gym Management System — Backend Domain API & QA Guide

**Owner:** Ashish (Backend Developer + QA)  
**Base URL:** `/api/v1` (Interactive OpenAPI docs at `/api/v1/docs` and `/api/v1/redoc`)

---

## 1. Shared Foundation & Tenant Isolation Contract (Coordination with Saikh)

- **Shared SQLAlchemy Base & Session:** Reuses `app.db.base.Base` and `app.db.session.get_db`. No duplicate `Gym`, `User`, `Member`, or `Trainer` models exist.
- **Tenant Derivation:** Every domain endpoint derives `gym_id` strictly from the authenticated user (`deps.require_gym_id(current_user)` / `tenant.get_user_gym_id(current_user)`). No domain request schema accepts `gym_id` from client input.
- **Role Scoping:**
  - `GYM_ADMIN`: full CRUD/read scope within their own `gym_id`.
  - `TRAINER`: read/write access on workouts, diets, progress, and attendance **only** for members with an active `TrainerAssignment` in their `gym_id`.
  - `CUSTOMER`: read/write self-ownership (`Member.user_id == current_user.id`) for own memberships, payments, QR token generation, progress logs, and notifications; read-only on own workout/diet plans.
  - `SUPER_ADMIN`: rejected on gym-scoped domain writes (`403`) where an explicit `gym_id` is required.
- **Money & Time Standards:** All monetary fields use `NUMERIC(10, 2)` (`Decimal`). All timestamps are timezone-aware UTC (`DateTime(timezone=True)`).
- **Foundation Items Noted for Saikh (Untouched):**
  - `app/schemas/gym.py` (`GymOut`) declares `created_at` and `updated_at` as `str` instead of `datetime`.
  - `app/api/v1/endpoints/auth.py` (`/me`) returns raw `User` ORM without `response_model=UserOut`.
  - `app/main.py` does not mount `CORSMiddleware` yet.

---

## 2. Domain Endpoints Overview

### Membership Plans (`/api/v1/membership-plans`)
- `POST /` (`GYM_ADMIN`): Create plan (`name` unique per gym, `price >= 0`, `duration_days > 0`).
- `GET /` (Gym users): List plans in gym (`active_only=true` enforced for non-admins).
- `GET /{plan_id}` (Gym users): Get plan in own gym (`404` across tenants).
- `PUT /{plan_id}` (`GYM_ADMIN`): Update plan.

### Memberships (`/api/v1/memberships`)
- `POST /` (`GYM_ADMIN`): Create subscription (`activate_immediately=true` blocks duplicate active memberships with `409`; `false` creates `PENDING` awaiting payment).
- `GET /` (`GYM_ADMIN` gym-wide; `CUSTOMER` self-only; `TRAINER` `403`).
- `GET /{membership_id}` (`GYM_ADMIN` or owning `CUSTOMER`).
- `POST /{membership_id}/renew` (`GYM_ADMIN`): Transitions prior `ACTIVE` row to `RENEWED` and creates a new `ACTIVE` period preserving `price_snapshot` history.
- `POST /{membership_id}/cancel` (`GYM_ADMIN`): Cancels a `PENDING` or `ACTIVE` membership.

### Trainer Assignments (`/api/v1/trainer-assignments`)
- `POST /` (`GYM_ADMIN`): Assign active `trainer_id` to active `member_id` in same gym (`409` on duplicate active assignment).
- `GET /` (`GYM_ADMIN` gym-wide; `TRAINER` own assignments; `CUSTOMER` own assignments).
- `POST /{assignment_id}/deactivate` (`GYM_ADMIN`): Marks assignment inactive (`unassigned_at` UTC).

### Payments & Online Sandbox (`/api/v1/payments`)
- `POST /manual` (`GYM_ADMIN`): Records `CASH`, `CARD_POS`, `BANK_TRANSFER`, or `UPI` payment. Supports per-gym `idempotency_key` (`200` on identical replay, `409` on parameter mismatch). Automatically activates a linked `PENDING` membership when `amount == price_snapshot`.
- `POST /online/checkout` (`CUSTOMER` self or `GYM_ADMIN`): Creates a server-priced `PENDING` sandbox order (`gateway_order_id`).
- `POST /online/webhook` (Gateway callback): Verifies `X-Webhook-Signature` (`HMAC-SHA256` hex digest of raw request body using `PAYMENT_WEBHOOK_SECRET`), checks atomic `WebhookEvent.event_id` idempotency, validates `amount` & `currency`, activates linked `PENDING` membership, and emits payment notification + email log.
- `GET /` & `GET /{payment_id}` (`GYM_ADMIN` or owning `CUSTOMER`).
- `POST /{payment_id}/refund` (`GYM_ADMIN`): Transitions `PAID` -> `REFUNDED`.

### QR Tokens & Attendance (`/api/v1/attendance`)
- `POST /qr-token` (`CUSTOMER` self or `GYM_ADMIN` with `member_id`): Mints short-lived signed JWT (`type="qr_checkin"`, `gym_id`, `member_id`, `jti`, `exp`) only if member has an active unexpired membership.
- `POST /check-in` (`GYM_ADMIN` or `TRAINER`): Verifies signature, expiry, matching `gym_id`, active membership, unused `jti` (replay protection -> `409`), and absence of an open check-in session (`409`).
- `POST /{attendance_id}/check-out` (`GYM_ADMIN`, `TRAINER`, or owning `CUSTOMER`): Closes open session.
- `GET /` (`GYM_ADMIN` gym-wide; `TRAINER` actively assigned members only; `CUSTOMER` self-only).

### Fitness Domain (`/api/v1/workouts`, `/api/v1/diets`, `/api/v1/progress`)
- `POST /`, `GET /`, `GET /{plan_id}`, `PUT /{plan_id}`, `POST /{plan_id}/exercises|meals`, `DELETE /{plan_id}/exercises|meals/{id}`: `GYM_ADMIN` or actively assigned `TRAINER`; `CUSTOMER` read-only on own plans.
- `POST /api/v1/progress/` & `GET /api/v1/progress/`: `GYM_ADMIN`, actively assigned `TRAINER`, and owning `CUSTOMER` can log/view body metrics (`weight_kg`, `body_fat_pct`, `chest_cm`, `waist_cm`).

### Notifications & Email Logs (`/api/v1/notifications`, `/api/v1/email-logs`)
- `POST /api/v1/notifications/` (`GYM_ADMIN`): Creates in-app notification for a gym user (optional `send_email=true` dispatches/logs via `services.notifications.send_and_log_email`).
- `GET /api/v1/notifications/`, `POST /{id}/read`, `POST /read-all`: User-scoped read/unread state.
- `GET /api/v1/email-logs/` & `POST /api/v1/email-logs/send` (`GYM_ADMIN`): Gym-scoped email audit log and manual dispatch.

---

## 3. Running Tests Locally

```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\pytest.exe -v
```
