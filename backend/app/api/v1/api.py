from fastapi import APIRouter

from app.api.v1.endpoints import (
    attendance,
    auth,
    gyms,
    members,
    memberships,
    notifications,
    payments,
    trainers,
)

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(gyms.router, prefix="/gyms", tags=["gyms"])
api_router.include_router(members.router, prefix="/members", tags=["members"])
api_router.include_router(trainers.router, prefix="/trainers", tags=["trainers"])
api_router.include_router(
    memberships.plans_router, prefix="/membership-plans", tags=["membership-plans"]
)
api_router.include_router(
    memberships.memberships_router, prefix="/memberships", tags=["memberships"]
)
api_router.include_router(
    memberships.assignments_router,
    prefix="/trainer-assignments",
    tags=["trainer-assignments"],
)
api_router.include_router(
    notifications.notifications_router,
    prefix="/notifications",
    tags=["notifications"],
)
api_router.include_router(
    notifications.email_logs_router,
    prefix="/email-logs",
    tags=["email-logs"],
)
api_router.include_router(payments.router, prefix="/payments", tags=["payments"])
api_router.include_router(attendance.router, prefix="/attendance", tags=["attendance"])
