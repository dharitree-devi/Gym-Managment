import hashlib
import hmac
from decimal import Decimal
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, Response, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.api.v1.endpoints.memberships import activate_pending_membership
from app.core import deps
from app.core.config import settings
from app.core.tenant import filter_by_gym
from app.core.time import ensure_utc, utcnow
from app.db.session import get_db
from app.models.member import Member
from app.models.membership import Membership, MembershipPlan, MembershipStatus
from app.models.notification import NotificationCategory
from app.models.payment import (
    Payment,
    PaymentMethod,
    PaymentSource,
    PaymentStatus,
    WebhookEvent,
)
from app.models.user import User, UserRole
from app.schemas.payment import (
    ManualPaymentCreate,
    OnlineCheckoutCreate,
    OnlineCheckoutOut,
    OnlineWebhookPayload,
    PaymentOut,
    PaymentRefundRequest,
    WebhookAckOut,
)
from app.services.notifications import create_in_app_notification, send_and_log_email

router = APIRouter()


@router.post("/manual", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def record_manual_payment(
    payment_in: ManualPaymentCreate,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin records a manual payment (cash/POS/bank/UPI) in their own gym.

    Supports per-gym idempotency_key deduplication and automatically activates a
    linked PENDING membership when the paid amount matches its price_snapshot.
    """
    gym_id = deps.require_gym_id(current_user)

    if payment_in.idempotency_key:
        existing = (
            db.query(Payment)
            .filter(
                Payment.gym_id == gym_id,
                Payment.idempotency_key == payment_in.idempotency_key,
            )
            .first()
        )
        if existing:
            if (
                existing.member_id != payment_in.member_id
                or existing.amount != payment_in.amount
                or existing.payment_method != payment_in.payment_method
                or existing.membership_id != payment_in.membership_id
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Idempotency key already used with different payment parameters",
                )
            response.status_code = status.HTTP_200_OK
            return existing

    member = (
        db.query(Member)
        .filter(filter_by_gym(Member, gym_id), Member.id == payment_in.member_id)
        .first()
    )
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Member not found"
        )
    if not member.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Member is inactive"
        )

    paid_at = ensure_utc(payment_in.paid_at) or utcnow()

    membership: Membership | None = None
    if payment_in.membership_id is not None:
        membership = (
            db.query(Membership)
            .filter(
                filter_by_gym(Membership, gym_id),
                Membership.id == payment_in.membership_id,
            )
            .first()
        )
        if not membership:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Membership not found"
            )
        if membership.member_id != member.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Membership does not belong to the specified member",
            )
        if membership.status == MembershipStatus.CANCELLED.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot record payment for a cancelled membership",
            )
        if membership.status == MembershipStatus.PENDING.value:
            if payment_in.amount != membership.price_snapshot:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Payment amount must match pending membership price",
                )
            plan = (
                db.query(MembershipPlan)
                .filter(
                    filter_by_gym(MembershipPlan, gym_id),
                    MembershipPlan.id == membership.plan_id,
                )
                .first()
            )
            if not plan:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Membership plan not found",
                )
            activate_pending_membership(db, membership, member, plan, paid_at)

    payment = Payment(
        gym_id=gym_id,
        member_id=member.id,
        membership_id=membership.id if membership else None,
        recorded_by_user_id=current_user.id,
        amount=payment_in.amount,
        currency=payment_in.currency,
        payment_method=payment_in.payment_method,
        payment_source=PaymentSource.MANUAL.value,
        status=PaymentStatus.PAID.value,
        reference_no=payment_in.reference_no,
        idempotency_key=payment_in.idempotency_key,
        paid_at=paid_at,
        notes=payment_in.notes,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


@router.get("/", response_model=list[PaymentOut])
def list_payments(
    member_id: int | None = Query(default=None, gt=0),
    membership_id: int | None = Query(default=None, gt=0),
    status_filter: PaymentStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """List payments. GYM_ADMIN sees gym-wide; CUSTOMER sees own payments only."""
    gym_id = deps.require_gym_id(current_user)
    query = db.query(Payment).filter(filter_by_gym(Payment, gym_id))

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if member_id is not None and member_id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only view their own payments",
            )
        query = query.filter(Payment.member_id == current_member.id)
    elif current_user.role == UserRole.GYM_ADMIN.value:
        if member_id is not None:
            query = query.filter(Payment.member_id == member_id)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )

    if membership_id is not None:
        query = query.filter(Payment.membership_id == membership_id)
    if status_filter is not None:
        query = query.filter(Payment.status == status_filter.value)

    return query.order_by(Payment.created_at.desc(), Payment.id.desc()).all()


@router.get("/{payment_id}", response_model=PaymentOut)
def get_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Get a single payment (GYM_ADMIN in gym, or CUSTOMER owning it)."""
    gym_id = deps.require_gym_id(current_user)
    payment = (
        db.query(Payment)
        .filter(filter_by_gym(Payment, gym_id), Payment.id == payment_id)
        .first()
    )
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found"
        )

    if current_user.role == UserRole.CUSTOMER.value:
        current_member = deps.get_current_member(current_user=current_user, db=db)
        if payment.member_id != current_member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only view their own payments",
            )
    elif current_user.role != UserRole.GYM_ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )

    return payment


@router.post("/{payment_id}/refund", response_model=PaymentOut)
def refund_payment(
    payment_id: int,
    refund_in: PaymentRefundRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.require_gym_admin),
) -> Any:
    """Gym Admin marks a PAID payment as REFUNDED."""
    gym_id = deps.require_gym_id(current_user)
    payment = (
        db.query(Payment)
        .filter(filter_by_gym(Payment, gym_id), Payment.id == payment_id)
        .first()
    )
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found"
        )
    if payment.status != PaymentStatus.PAID.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot refund payment with status '{payment.status}'",
        )

    payment.status = PaymentStatus.REFUNDED.value
    payment.refunded_at = utcnow()
    if refund_in.reason:
        payment.notes = (
            f"{payment.notes}\nRefund: {refund_in.reason}"
            if payment.notes
            else f"Refund: {refund_in.reason}"
        )
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment


def sign_webhook_payload(raw_body: bytes) -> str:
    """Compute HMAC-SHA256 hex signature for sandbox gateway webhook verification."""
    return hmac.new(
        settings.PAYMENT_WEBHOOK_SECRET.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()


@router.post(
    "/online/checkout",
    response_model=OnlineCheckoutOut,
    status_code=status.HTTP_201_CREATED,
)
def create_online_checkout(
    checkout_in: OnlineCheckoutCreate,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_user),
) -> Any:
    """Create a sandbox online checkout order for a CUSTOMER or GYM_ADMIN."""
    gym_id = deps.require_gym_id(current_user)

    if current_user.role == UserRole.CUSTOMER.value:
        member = deps.get_current_member(current_user=current_user, db=db)
        if checkout_in.member_id is not None and checkout_in.member_id != member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Customers can only initiate checkout for themselves",
            )
    elif current_user.role == UserRole.GYM_ADMIN.value:
        if checkout_in.member_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="member_id is required when Gym Admin initiates checkout",
            )
        member = (
            db.query(Member)
            .filter(filter_by_gym(Member, gym_id), Member.id == checkout_in.member_id)
            .first()
        )
        if not member:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Member not found"
            )
        if not member.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Member is inactive"
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Customers or Gym Admins can initiate online checkout",
        )

    if checkout_in.idempotency_key:
        existing = (
            db.query(Payment)
            .filter(
                Payment.gym_id == gym_id,
                Payment.idempotency_key == checkout_in.idempotency_key,
            )
            .first()
        )
        if existing:
            if existing.member_id != member.id or existing.gateway_order_id is None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Idempotency key already used with different checkout parameters",
                )
            response.status_code = status.HTTP_200_OK
            return OnlineCheckoutOut(
                payment_id=existing.id,
                membership_id=existing.membership_id or 0,
                gym_id=existing.gym_id,
                member_id=existing.member_id,
                provider=settings.PAYMENT_GATEWAY_PROVIDER,
                gateway_order_id=existing.gateway_order_id,
                amount=existing.amount,
                currency=existing.currency,
                status=existing.status,
            )

    if checkout_in.plan_id is not None:
        plan = (
            db.query(MembershipPlan)
            .filter(
                filter_by_gym(MembershipPlan, gym_id),
                MembershipPlan.id == checkout_in.plan_id,
            )
            .first()
        )
        if not plan:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Membership plan not found"
            )
        if not plan.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Membership plan is inactive",
            )
        membership = Membership(
            gym_id=gym_id,
            member_id=member.id,
            plan_id=plan.id,
            status=MembershipStatus.PENDING.value,
            price_snapshot=plan.price,
        )
        db.add(membership)
        db.flush()
    else:
        membership = (
            db.query(Membership)
            .filter(
                filter_by_gym(Membership, gym_id),
                Membership.id == checkout_in.membership_id,
            )
            .first()
        )
        if not membership:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Membership not found"
            )
        if membership.member_id != member.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Membership does not belong to target member",
            )
        if membership.status != MembershipStatus.PENDING.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PENDING memberships can be paid via checkout",
            )

    if membership.price_snapshot <= Decimal("0.00"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Online checkout requires an amount greater than 0",
        )

    order_id = f"ord_{uuid4().hex[:20]}"
    payment = Payment(
        gym_id=gym_id,
        member_id=member.id,
        membership_id=membership.id,
        recorded_by_user_id=current_user.id,
        amount=membership.price_snapshot,
        currency=checkout_in.currency,
        payment_method=PaymentMethod.ONLINE_SANDBOX.value,
        payment_source=PaymentSource.ONLINE_SANDBOX.value,
        status=PaymentStatus.PENDING.value,
        gateway_order_id=order_id,
        idempotency_key=checkout_in.idempotency_key,
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)

    return OnlineCheckoutOut(
        payment_id=payment.id,
        membership_id=membership.id,
        gym_id=gym_id,
        member_id=member.id,
        provider=settings.PAYMENT_GATEWAY_PROVIDER,
        gateway_order_id=order_id,
        amount=payment.amount,
        currency=payment.currency,
        status=payment.status,
    )


@router.post("/online/webhook", response_model=WebhookAckOut)
async def online_payment_webhook(
    request: Request,
    x_webhook_signature: str | None = Header(default=None, alias="X-Webhook-Signature"),
    db: Session = Depends(get_db),
) -> Any:
    """Handle verified idempotent payment gateway sandbox webhook events."""
    raw_body = await request.body()
    if not x_webhook_signature:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing webhook signature",
        )

    expected_sig = sign_webhook_payload(raw_body)
    if not hmac.compare_digest(x_webhook_signature.strip().lower(), expected_sig.lower()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid webhook signature",
        )

    try:
        payload = OnlineWebhookPayload.model_validate_json(raw_body)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=exc.errors(),
        )

    existing_event = (
        db.query(WebhookEvent)
        .filter(WebhookEvent.event_id == payload.event_id)
        .first()
    )
    if existing_event:
        existing_payment = (
            db.query(Payment)
            .filter(
                Payment.gym_id == existing_event.gym_id,
                Payment.gateway_order_id == existing_event.gateway_order_id,
            )
            .first()
        )
        return WebhookAckOut(
            status="already_processed",
            event_id=payload.event_id,
            payment_id=existing_payment.id if existing_payment else 0,
            payment_status=existing_payment.status if existing_payment else "UNKNOWN",
        )

    payment = (
        db.query(Payment)
        .filter(Payment.gateway_order_id == payload.gateway_order_id)
        .first()
    )
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment order not found",
        )

    if payload.amount != payment.amount or payload.currency != payment.currency:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Webhook amount or currency mismatch",
        )

    now = utcnow()
    if payload.event_type == "payment.captured":
        if payment.status != PaymentStatus.PAID.value:
            payment.status = PaymentStatus.PAID.value
            payment.gateway_payment_id = (
                payload.gateway_payment_id or f"pay_{uuid4().hex[:16]}"
            )
            payment.paid_at = now
            db.add(payment)

            member = db.query(Member).filter(Member.id == payment.member_id).first()
            if payment.membership_id is not None and member is not None:
                membership = (
                    db.query(Membership)
                    .filter(
                        Membership.gym_id == payment.gym_id,
                        Membership.id == payment.membership_id,
                    )
                    .first()
                )
                if membership and membership.status == MembershipStatus.PENDING.value:
                    plan = (
                        db.query(MembershipPlan)
                        .filter(
                            MembershipPlan.gym_id == payment.gym_id,
                            MembershipPlan.id == membership.plan_id,
                        )
                        .first()
                    )
                    if plan:
                        activate_pending_membership(
                            db, membership, member, plan, now
                        )

            if member is not None:
                target_user = (
                    db.query(User)
                    .filter(User.id == member.user_id, User.gym_id == payment.gym_id)
                    .first()
                )
                if target_user is not None:
                    create_in_app_notification(
                        db,
                        gym_id=payment.gym_id,
                        user_id=target_user.id,
                        title="Payment Confirmed",
                        message=(
                            f"Online payment of {payment.amount} {payment.currency} "
                            f"for order {payment.gateway_order_id} was captured."
                        ),
                        category=NotificationCategory.PAYMENT.value,
                    )
                    send_and_log_email(
                        db,
                        gym_id=payment.gym_id,
                        recipient_user_id=target_user.id,
                        recipient_email=target_user.email,
                        subject="Jovix Gym Payment Receipt",
                        body=(
                            f"Your payment of {payment.amount} {payment.currency} "
                            f"(Order: {payment.gateway_order_id}) has been confirmed."
                        ),
                    )
    elif payload.event_type == "payment.failed":
        if payment.status == PaymentStatus.PENDING.value:
            payment.status = PaymentStatus.FAILED.value
            db.add(payment)

    event_record = WebhookEvent(
        gym_id=payment.gym_id,
        event_id=payload.event_id,
        provider=settings.PAYMENT_GATEWAY_PROVIDER,
        event_type=payload.event_type,
        gateway_order_id=payload.gateway_order_id,
        payload_hash=hashlib.sha256(raw_body).hexdigest(),
        processed_at=now,
    )
    db.add(event_record)
    db.commit()
    db.refresh(payment)

    return WebhookAckOut(
        status="processed",
        event_id=payload.event_id,
        payment_id=payment.id,
        payment_status=payment.status,
    )
