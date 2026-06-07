"""Schemas for news categories, articles, and headline responses."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field


class NewsCategory(str, Enum):
    """Categories supported by NewsAPI's top-headlines endpoint."""

    BUSINESS = "business"
    ENTERTAINMENT = "entertainment"
    GENERAL = "general"
    HEALTH = "health"
    SCIENCE = "science"
    SPORTS = "sports"
    TECHNOLOGY = "technology"


class CategoryInfo(BaseModel):
    """A selectable news category with a human-friendly label."""

    id: NewsCategory
    label: str


class CategoriesResponse(BaseModel):
    categories: List[CategoryInfo]


class Article(BaseModel):
    """A normalised news article (a cleaned-up NewsAPI article)."""

    title: str
    description: Optional[str] = None
    content: Optional[str] = None
    url: Optional[str] = None
    image_url: Optional[str] = Field(default=None, alias="urlToImage")
    source: Optional[str] = None
    author: Optional[str] = None
    published_at: Optional[datetime] = Field(default=None, alias="publishedAt")

    model_config = {"populate_by_name": True}


class HeadlinesResponse(BaseModel):
    """Top headlines for a given category."""

    category: NewsCategory
    count: int
    articles: List[Article]
