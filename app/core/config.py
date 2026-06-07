"""Application configuration loaded from environment variables / .env.

Uses pydantic-settings so that configuration is validated, typed, and cached.
Access settings through :func:`get_settings` (an lru_cache singleton) rather
than instantiating ``Settings`` directly, so the .env file is parsed only once.
"""
from __future__ import annotations

from enum import Enum
from functools import lru_cache
from typing import Annotated, List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Environment(str, Enum):
    DEVELOPMENT = "development"
    STAGING = "staging"
    PRODUCTION = "production"


class LLMProvider(str, Enum):
    GEMINI = "gemini"
    OPENAI = "openai"
    OLLAMA = "ollama"


class Settings(BaseSettings):
    """Strongly-typed application settings."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ---- Application ----
    app_name: str = "AI Newspaper API"
    environment: Environment = Environment.DEVELOPMENT
    debug: bool = True
    log_level: str = "INFO"
    host: str = "0.0.0.0"
    port: int = 8000
    # NoDecode stops pydantic-settings from JSON-decoding the raw env value so
    # our validator can split a plain comma-separated string instead.
    cors_origins: Annotated[List[str], NoDecode] = Field(
        default_factory=lambda: ["*"]
    )

    # ---- NewsAPI ----
    news_api_key: str = ""
    news_api_base_url: str = "https://newsapi.org/v2"
    news_default_country: str = "us"
    news_default_language: str = "en"
    news_headlines_count: int = 3

    # ---- LLM provider selection ----
    llm_provider: LLMProvider = LLMProvider.GEMINI

    # ---- Gemini ----
    gemini_api_key: str = ""
    gemini_model: str = "gemini-1.5-flash"

    # ---- OpenAI-compatible ----
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"

    # ---- Ollama (local LLM, OpenAI-compatible API) ----
    ollama_base_url: str = "http://localhost:11434/v1"
    ollama_model: str = "phi"

    # ---- HTTP client ----
    http_timeout_seconds: float = 20.0
    http_max_retries: int = 3

    # ---- Cache ----
    cache_ttl_seconds: int = 300

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_cors_origins(cls, value: object) -> object:
        """Allow CORS_ORIGINS to be provided as a comma-separated string."""
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @property
    def is_production(self) -> bool:
        return self.environment == Environment.PRODUCTION


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance (parsed once per process)."""
    return Settings()
