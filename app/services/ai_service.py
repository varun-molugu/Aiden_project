"""AI assistant orchestration.

Combines live news context (via :class:`NewsService`) with an LLM (via
:class:`LLMClient`) to answer user questions and summarise headlines. This is
the layer that owns prompt construction so providers stay interchangeable.
"""
from __future__ import annotations

import logging
from typing import List, Optional

from app.core.exceptions import ConfigurationError
from app.models.chat import (
    ChatRequest,
    ChatResponse,
    SourceArticle,
    SummarizeRequest,
    SummarizeResponse,
)
from app.models.news import Article
from app.services.llm import LLMClient
from app.services.news_service import NewsService

logger = logging.getLogger(__name__)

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

        Relevance order:
        1. An explicit ``query`` topic, if supplied.
        2. Otherwise the reader's own ``question`` text, so the context matches
           what they actually asked (not just the category they're browsing).
        3. If a search yields nothing, fall back to the category's top headlines.
        """
        search_term = request.query or request.question
        articles: List[Article] = []

        if search_term:
            try:
                articles = await self._news.search_articles(search_term, limit=5)
            except Exception as exc:  # a failed search shouldn't kill the answer
                logger.warning("Context search failed for %r: %s", search_term, exc)

        if not articles and request.category:
            articles = await self._news.get_top_headlines(request.category, limit=5)

        return articles

    @staticmethod
    def _format_context(articles: List[Article]) -> str:
        lines = []
        for i, a in enumerate(articles, start=1):
            desc = a.description or a.content or ""
            source = f" ({a.source})" if a.source else ""
            lines.append(f"{i}. {a.title}{source}\n   {desc}".rstrip())
        return "\n".join(lines)
