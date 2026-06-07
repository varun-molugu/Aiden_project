"""FastAPI application factory and entrypoint.

Wires together configuration, logging, middleware, error handling, the shared
HTTP client, services, and routers. Shared resources are created in the
lifespan handler and torn down cleanly on shutdown.
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.core.config import get_settings
from app.core.exceptions import ConfigurationError, register_exception_handlers
from app.core.logging import configure_logging
from app.routes import chat, health, news
from app.services.ai_service import AIService
from app.services.llm import build_llm_client
from app.services.news_service import NewsService

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create shared resources on startup; dispose of them on shutdown."""
    settings = get_settings()
    configure_logging(settings.log_level)
    logger.info("Starting %s (env=%s)", settings.app_name, settings.environment.value)

    http_client = httpx.AsyncClient(timeout=settings.http_timeout_seconds)
    news_service = NewsService(settings, http_client)

    # Build the LLM client eagerly so misconfiguration surfaces in logs at
    # startup, but don't let a missing key take down the news endpoints —
    # the AI assistant routes will return a clear configuration error instead.
    try:
        llm_client = build_llm_client(settings, http_client)
        logger.info("LLM provider: %s (model=%s)", llm_client.provider, llm_client.model)
    except ConfigurationError as exc:
        llm_client = None
        logger.warning("LLM disabled: %s News endpoints remain available.", exc.message)

    ai_service = AIService(news_service, llm_client)

    app.state.http_client = http_client
    app.state.news_service = news_service
    app.state.ai_service = ai_service

    try:
        yield
    finally:
        await http_client.aclose()
        logger.info("Shutdown complete; HTTP client closed.")


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        description="Backend API for an AI-powered newspaper.",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    api_prefix = "/api/v1"
    app.include_router(health.router, prefix=api_prefix)
    app.include_router(news.router, prefix=api_prefix)
    app.include_router(chat.router, prefix=api_prefix)

    @app.get("/", tags=["root"], include_in_schema=False)
    async def root() -> dict:
        return {
            "service": settings.app_name,
            "version": __version__,
            "docs": "/docs",
            "health": f"{api_prefix}/health",
        }

    return app


app = create_app()
