"""News browsing endpoints: list categories and fetch top headlines."""
from __future__ import annotations

from fastapi import APIRouter, Query

from app.dependencies import NewsServiceDep
from app.models.news import (
    CategoriesResponse,
    CategoryInfo,
    HeadlinesResponse,
    NewsCategory,
)
from app.services.news_service import NewsService

router = APIRouter(prefix="/news", tags=["news"])


@router.get(
    "/categories",
    response_model=CategoriesResponse,
    summary="List available news categories",
)
async def list_categories() -> CategoriesResponse:
    return CategoriesResponse(
        categories=[
            CategoryInfo(id=c, label=c.value.capitalize()) for c in NewsCategory
        ]
    )


@router.get(
    "/{category}/headlines",
    response_model=HeadlinesResponse,
    summary="Top headlines for a category",
)
async def get_headlines(
    category: NewsCategory,
    limit: int = Query(
        default=3, ge=1, le=20, description="Number of headlines to return"
    ),
    news_service: NewsService = NewsServiceDep,
) -> HeadlinesResponse:
    articles = await news_service.get_top_headlines(category, limit=limit)
    return HeadlinesResponse(
        category=category, count=len(articles), articles=articles
    )
