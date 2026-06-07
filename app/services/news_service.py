"""NewsAPI integration.

Wraps NewsAPI's ``/top-headlines`` and ``/everything`` endpoints behind a small,
typed async service. Responses are normalised into :class:`Article` models and
cached in-memory for ``CACHE_TTL_SECONDS`` to reduce upstream calls.
"""
from __future__ import annotations

import logging
from typing import List, Optional

import httpx
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

from app.core.config import Settings
from app.core.exceptions import ConfigurationError, UpstreamServiceError
from app.models.news import Article, NewsCategory
from app.services.cache import TTLCache

logger = logging.getLogger(__name__)

# Errors worth retrying: transient network issues and 5xx upstream errors.
_RETRYABLE = (httpx.TransportError, httpx.HTTPStatusError)


class NewsService:
    """Async client for NewsAPI."""

    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self._settings = settings
        self._client = client
        self._cache = TTLCache(ttl_seconds=settings.cache_ttl_seconds)

    @property
    def _headers(self) -> dict:
        if not self._settings.news_api_key:
            raise ConfigurationError("NEWS_API_KEY is not configured.")
        return {"X-Api-Key": self._settings.news_api_key}

    async def get_top_headlines(
        self,
        category: NewsCategory,
        limit: Optional[int] = None,
    ) -> List[Article]:
        """Return the top ``limit`` headlines for a category (cached)."""
        limit = limit or self._settings.news_headlines_count
        cache_key = f"headlines:{category.value}:{limit}:{self._settings.news_default_country}"

        cached = await self._cache.get(cache_key)
        if cached is not None:
            logger.debug("Cache hit for %s", cache_key)
            return cached

        params = {
            "category": category.value,
            "country": self._settings.news_default_country,
            "pageSize": limit,
        }
        data = await self._get("/top-headlines", params)
        articles = self._parse_articles(data.get("articles", []))[:limit]

        await self._cache.set(cache_key, articles)
        return articles

    async def search_articles(
        self, query: str, limit: int = 5
    ) -> List[Article]:
        """Search recent articles by free-text query via ``/everything``."""
        cache_key = f"search:{query.lower()}:{limit}:{self._settings.news_default_language}"
        cached = await self._cache.get(cache_key)
        if cached is not None:
            return cached

        params = {
            "q": query,
            "language": self._settings.news_default_language,
            "sortBy": "publishedAt",
            "pageSize": limit,
        }
        data = await self._get("/everything", params)
        articles = self._parse_articles(data.get("articles", []))[:limit]

        await self._cache.set(cache_key, articles)
        return articles

    # ---- internals ----------------------------------------------------------

    @retry(
        retry=retry_if_exception_type(_RETRYABLE),
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=0.5, max=5),
        reraise=True,
    )
    async def _get(self, path: str, params: dict) -> dict:
        url = f"{self._settings.news_api_base_url}{path}"
        try:
            response = await self._client.get(url, params=params, headers=self._headers)
            # NewsAPI signals its own errors with a JSON body + non-2xx status.
            if response.status_code >= 500:
                response.raise_for_status()  # triggers retry
            payload = response.json()
        except httpx.HTTPStatusError:
            raise  # handled by retry; if exhausted, surfaces below
        except httpx.HTTPError as exc:
            logger.error("NewsAPI request failed: %s", exc)
            raise UpstreamServiceError("Failed to reach NewsAPI.") from exc

        if payload.get("status") != "ok":
            message = payload.get("message", "Unknown NewsAPI error.")
            logger.error("NewsAPI error: %s", message)
            raise UpstreamServiceError(f"NewsAPI error: {message}")

        return payload

    @staticmethod
    def _parse_articles(raw_articles: list) -> List[Article]:
        articles: List[Article] = []
        for raw in raw_articles:
            if not raw or not raw.get("title") or raw.get("title") == "[Removed]":
                continue
            source = raw.get("source") or {}
            articles.append(
                Article.model_validate(
                    {
                        **raw,
                        "source": source.get("name") if isinstance(source, dict) else source,
                    }
                )
            )
        return articles
