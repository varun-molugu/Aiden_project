"""Application-specific exceptions and FastAPI exception handlers.

Domain/service code raises the typed exceptions defined here. The handlers
registered via :func:`register_exception_handlers` translate them into clean,
consistent JSON error responses so routes never have to build error payloads.
"""
from __future__ import annotations

import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


class AppError(Exception):
    """Base class for expected, handled application errors."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    error_code: str = "internal_error"

    def __init__(self, message: str, *, detail: object | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.detail = detail


class ConfigurationError(AppError):
    """A required setting (e.g. an API key) is missing or invalid."""

    status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
    error_code = "configuration_error"


class UpstreamServiceError(AppError):
    """An upstream provider (NewsAPI / LLM) failed or returned an error."""

    status_code = status.HTTP_502_BAD_GATEWAY
    error_code = "upstream_error"


class NotFoundError(AppError):
    """A requested resource does not exist."""

    status_code = status.HTTP_404_NOT_FOUND
    error_code = "not_found"


class InvalidInputError(AppError):
    """Caller-supplied input was invalid (e.g. unknown category)."""

    status_code = status.HTTP_400_BAD_REQUEST
    error_code = "invalid_input"


def _error_payload(error_code: str, message: str, detail: object | None = None) -> dict:
    body: dict = {"error": {"code": error_code, "message": message}}
    if detail is not None:
        body["error"]["detail"] = detail
    return body


def register_exception_handlers(app: FastAPI) -> None:
    """Attach JSON exception handlers to the FastAPI app."""

    @app.exception_handler(AppError)
    async def _handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        log = logger.error if exc.status_code >= 500 else logger.warning
        log("%s: %s", exc.error_code, exc.message, exc_info=exc.status_code >= 500)
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(exc.error_code, exc.message, exc.detail),
        )

    @app.exception_handler(RequestValidationError)
    async def _handle_validation_error(
        _: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=_error_payload(
                "validation_error",
                "Request validation failed.",
                exc.errors(),
            ),
        )

    @app.exception_handler(Exception)
    async def _handle_unexpected(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled exception: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=_error_payload(
                "internal_error", "An unexpected error occurred."
            ),
        )
