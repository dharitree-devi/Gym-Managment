from fastapi import Request
from fastapi.responses import JSONResponse


class AppException(Exception):
    """Base application exception.

    Carries an HTTP status code and a detail message. Raised in service/CRUD
    layers and converted to a JSON error response by the global exception handler
    registered in ``app/main.py``.
    """

    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
    )