from fastapi import APIRouter

from app.api.v1.endpoints import auth, gyms, members, trainers

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(gyms.router, prefix="/gyms", tags=["gyms"])
api_router.include_router(members.router, prefix="/members", tags=["members"])
api_router.include_router(trainers.router, prefix="/trainers", tags=["trainers"])