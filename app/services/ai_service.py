"""AI assistant orchestration.

Combines live news context (via :class:`NewsService`) with an LLM (via
:class:`LLMClient`) to answer user questions and summarise headlines. This is
the layer that owns prompt construction so providers stay interchangeable.
"""
from __future__ import annotations

import logging
import re
from typing import List, Optional

from app.core.exceptions import ConfigurationError
from app.models.chat import (
    ChatRequest,
    ChatResponse,
    SourceArticle,
    SummarizeRequest,
    SummarizeResponse,
)
from app.models.news import Article, NewsCategory
from app.services.llm import LLMClient
from app.services.news_service import NewsService

logger = logging.getLogger(__name__)

# Keywords that map a free-text question to a NewsAPI category. NewsAPI's
# category top-headlines endpoint returns reliably on-topic articles, whereas a
# free-text /everything search on a vague phrase like "science news" returns
# loosely-matched noise. So when a question clearly names a category, we ground
# the answer in that category's headlines instead of searching. Ordered most- to
# least-specific; the first category with a keyword hit wins.
_CATEGORY_KEYWORDS: list[tuple[NewsCategory, tuple[str, ...]]] = [
    (NewsCategory.SPORTS, (
        "sport", "sports", "cricket", "football", "soccer", "nba", "nfl",
        "basketball", "baseball", "tennis", "olympic", "fifa", "ipl", "hockey",
    )),
    (NewsCategory.TECHNOLOGY, (
        "tech", "technology", "ai", "artificial intelligence", "software",
        "gadget", "smartphone", "iphone", "android", "startup", "app",
    )),
    (NewsCategory.SCIENCE, (
        "science", "scientific", "space", "nasa", "physics", "biology",
        "chemistry", "astronomy", "research", "climate", "rocket",
    )),
    (NewsCategory.HEALTH, (
        "health", "medical", "medicine", "disease", "covid", "vaccine",
        "hospital", "wellness", "mental health", "fitness",
    )),
    (NewsCategory.BUSINESS, (
        "business", "economy", "economic", "market", "stock", "finance",
        "financial", "trade", "inflation", "earnings",
    )),
    (NewsCategory.ENTERTAINMENT, (
        "entertainment", "movie", "film", "celebrity", "music", "hollywood",
        "bollywood", "tv show", "actor", "singer", "concert",
    )),
    (NewsCategory.GENERAL, (
        "politics", "political", "election", "world news", "general", "weather",
    )),
]


def _detect_category(text: str) -> Optional[NewsCategory]:
    """Return the category a question is about, or None if unclear."""
    lowered = text.lower()
    for category, keywords in _CATEGORY_KEYWORDS:
        for kw in keywords:
            # Word-boundary match so "ai" doesn't fire inside "said", etc.
            if re.search(rf"\b{re.escape(kw)}\b", lowered):
                return category
    return None

_SYSTEM_PROMPT = (
    "You are the news assistant for an AI-powered newspaper. You are given a set "
    "of RECENT NEWS ARTICLES as context. These articles were fetched live moments "
    "ago, so treat them as your up-to-date source of truth: NEVER say you lack "
    "access to real-time information or the internet, and never describe yourself "
    "as 'just an AI language model'. Answer the reader's question by summarising "
    "and synthesising the provided articles, citing what they report. If the "
    "articles only partially cover the question, answer with what they do contain "
    "and briefly note what is missing. Keep answers concise, factual, and readable."
)

# Used only when no news articles could be retrieved for the question.
_NO_CONTEXT_SYSTEM_PROMPT = (
    "You are the assistant for an AI-powered newspaper. Answer the reader's "
    "question clearly and concisely from general knowledge. If the question asks "
    "about very recent events you cannot verify, briefly say the details may have "
    "changed and suggest checking the latest headlines."
)


class AIService:
    def __init__(
        self, news_service: NewsService, llm_client: Optional[LLMClient]
    ) -> None:
        self._news = news_service
        self._llm = llm_client

    @property
    def llm(self) -> LLMClient:
        """Return the LLM client, or raise if AI features are not configured."""
        if self._llm is None:
            raise ConfigurationError(
                "The AI assistant is not configured. Set an LLM API key "
                "(e.g. GEMINI_API_KEY) to enable this feature."
            )
        return self._llm

    async def answer_question(self, request: ChatRequest) -> ChatResponse:
        """Answer a user question, optionally grounded in live articles."""
        llm = self.llm
        articles = await self._gather_context(request)
        context = self._format_context(articles)

        if context:
            # Small models (e.g. phi) often ignore the system message and fall
            # back to "I can't access real-time info". So we repeat the key
            # instruction inside the user turn, which such models follow more
            # reliably, and frame the articles as the source of truth.
            prompt = (
                "You are given the latest news articles below. They are current "
                "and real — do NOT say you lack access to real-time information.\n\n"
                "ARTICLES:\n"
                f"{context}\n\n"
                "TASK: Answer the question using only the articles above. "
                "Summarise the relevant ones and name their sources. If none are "
                "relevant, say so plainly.\n\n"
                f"QUESTION: {request.question}\n\n"
                "ANSWER:"
            )
            system = _SYSTEM_PROMPT
        else:
            prompt = request.question
            system = _NO_CONTEXT_SYSTEM_PROMPT

        answer = await llm.generate(prompt, system=system)

        return ChatResponse(
            answer=answer,
            model=llm.model,
            provider=llm.provider,
            sources=[
                SourceArticle(title=a.title, url=a.url, source=a.source)
                for a in articles
            ],
        )

    async def summarize_category(self, request: SummarizeRequest) -> SummarizeResponse:
        """Summarise a category's top headlines into a short digest."""
        llm = self.llm
        articles = await self._news.get_top_headlines(request.category)
        if not articles:
            summary = f"No current headlines were found for {request.category.value}."
            return SummarizeResponse(
                category=request.category,
                summary=summary,
                model=llm.model,
                provider=llm.provider,
                articles=[],
            )

        context = self._format_context(articles)
        prompt = (
            f"Summarise today's top {request.category.value} headlines for a "
            f"newspaper reader. Style: {request.style}.\n\n"
            f"Headlines:\n{context}"
        )
        summary = await llm.generate(prompt, system=_SYSTEM_PROMPT)

        return SummarizeResponse(
            category=request.category,
            summary=summary,
            model=llm.model,
            provider=llm.provider,
            articles=articles,
        )

    # ---- internals ----------------------------------------------------------

    async def _gather_context(self, request: ChatRequest) -> List[Article]:
        """Fetch articles to ground the answer.

        Category headlines are far more reliable than a free-text search on a
        vague phrase (e.g. "science news" returns noise via /everything but real
        science via the category endpoint), so we prefer categories and fall back
        to search only for specific topics with no obvious category.

        Order:
        1. Explicit ``query`` topic field, if supplied -> search.
        2. A category named in the question (e.g. "sports news") -> that
           category's top headlines. This overrides a mismatched active tab.
        3. The category the reader is browsing -> its top headlines.
        4. The question text itself -> search (for specific, non-category topics).
        """
        # 1. An explicit topic filter the caller passed wins outright.
        if request.query:
            articles = await self._safe_search(request.query)
            if articles:
                return articles

        # 2. Did the question itself name a category? Trust that over the tab.
        detected = _detect_category(request.question)
        if detected:
            articles = await self._news.get_top_headlines(detected, limit=5)
            if articles:
                logger.debug("Grounding on detected category %s", detected.value)
                return articles

        # 3. Otherwise ground on the category the reader is browsing.
        if request.category:
            articles = await self._news.get_top_headlines(request.category, limit=5)
            if articles:
                return articles

        # 4. Last resort: a free-text search of the question.
        return await self._safe_search(request.question)

    async def _safe_search(self, term: str) -> List[Article]:
        """Search articles, swallowing failures so they don't kill the answer."""
        try:
            return await self._news.search_articles(term, limit=5)
        except Exception as exc:  # a failed search shouldn't break the chat
            logger.warning("Context search failed for %r: %s", term, exc)
            return []

    @staticmethod
    def _format_context(articles: List[Article]) -> str:
        lines = []
        for i, a in enumerate(articles, start=1):
            desc = a.description or a.content or ""
            source = f" ({a.source})" if a.source else ""
            lines.append(f"{i}. {a.title}{source}\n   {desc}".rstrip())
        return "\n".join(lines)
