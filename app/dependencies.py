"""FastAPI dependency providers.

Shared singletons (the HTTP client and the services that wrap it) are created
once during the app lifespan and stored on ``app.state``. These providers
simply expose them to routes via ``Depends`` so handlers stay thin and testable.
"""
from __future__ import annotations

from fastapi import Depends, Request

from app.core.config import Settings, get_settings
from app.services.ai_service import AIService
from app.services.news_service import NewsService


def get_news_service(request: Request) -> NewsService:
    return request.app.state.news_service


def get_ai_service(request: Request) -> AIService:
    return request.app.state.ai_service


# Re-exported so routes can depend on settings without importing core directly.
def settings_dependency() -> Settings:
    return get_settings()


SettingsDep = Depends(settings_dependency)
NewsServiceDep = Depends(get_news_service)
AIServiceDep = Depends(get_ai_service)
