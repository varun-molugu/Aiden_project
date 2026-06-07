"""AI assistant endpoints: ask questions and summarise categories."""
from __future__ import annotations

from fastapi import APIRouter

from app.dependencies import AIServiceDep
from app.models.chat import (
    ChatRequest,
    ChatResponse,
    SummarizeRequest,
    SummarizeResponse,
)
from app.services.ai_service import AIService

router = APIRouter(prefix="/chat", tags=["ai-assistant"])


@router.post(
    "/ask",
    response_model=ChatResponse,
    summary="Ask the AI news assistant a question",
)
async def ask(
    request: ChatRequest,
    ai_service: AIService = AIServiceDep,
) -> ChatResponse:
    return await ai_service.answer_question(request)


@router.post(
    "/summarize",
    response_model=SummarizeResponse,
    summary="Summarise a category's top headlines",
)
async def summarize(
    request: SummarizeRequest,
    ai_service: AIService = AIServiceDep,
) -> SummarizeResponse:
    return await ai_service.summarize_category(request)
