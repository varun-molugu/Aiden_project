"""Schemas for the AI assistant (chat) and article summarisation endpoints."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.news import Article, NewsCategory


class ChatRequest(BaseModel):
    """A user question for the AI news assistant."""

    question: str = Field(..., min_length=1, max_length=2000, description="User question")
    category: Optional[NewsCategory] = Field(
        default=None,
        description="Optional category to ground the answer in live headlines.",
    )
    query: Optional[str] = Field(
        default=None,
        max_length=500,
        description="Optional free-text topic used to fetch relevant articles.",
    )


class SourceArticle(BaseModel):
    """A trimmed article reference attached to an AI answer for attribution."""

    title: str
    url: Optional[str] = None
    source: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    model: str
    provider: str
    sources: List[SourceArticle] = Field(default_factory=list)


class SummarizeRequest(BaseModel):
    """Summarise a specific category's top headlines into a digest."""

    category: NewsCategory
    style: str = Field(
        default="concise",
        description="Summary style hint, e.g. 'concise', 'bullet points', 'eli5'.",
        max_length=100,
    )


class SummarizeResponse(BaseModel):
    category: NewsCategory
    summary: str
    model: str
    provider: str
    articles: List[Article] = Field(default_factory=list)
