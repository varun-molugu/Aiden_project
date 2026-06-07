"""LLM provider clients behind a common async interface.

Two providers are supported:

* :class:`GeminiClient`  — preferred, uses ``google-generativeai``.
* :class:`OpenAIClient`  — any OpenAI-compatible Chat Completions endpoint.

:func:`build_llm_client` selects the provider based on ``LLM_PROVIDER`` and
validates that the corresponding API key is present.
"""
from __future__ import annotations

import logging
from abc import ABC, abstractmethod

import httpx

from app.core.config import LLMProvider, Settings
from app.core.exceptions import ConfigurationError, UpstreamServiceError

logger = logging.getLogger(__name__)


class LLMClient(ABC):
    """Common async interface for chat-style text generation."""

    provider: str
    model: str

    @abstractmethod
    async def generate(self, prompt: str, *, system: str | None = None) -> str:
        """Return the model's text completion for ``prompt``."""


class GeminiClient(LLMClient):
    provider = LLMProvider.GEMINI.value

    def __init__(self, settings: Settings) -> None:
        if not settings.gemini_api_key:
            raise ConfigurationError("GEMINI_API_KEY is not configured.")
        # Imported lazily so the app can boot without the dependency when
        # OpenAI is the selected provider.
        import google.generativeai as genai

        genai.configure(api_key=settings.gemini_api_key)
        self._genai = genai
        self.model = settings.gemini_model

    async def generate(self, prompt: str, *, system: str | None = None) -> str:
        try:
            model = self._genai.GenerativeModel(
                self.model, system_instruction=system
            )
            response = await model.generate_content_async(prompt)
            text = (getattr(response, "text", "") or "").strip()
            if not text:
                raise UpstreamServiceError("Gemini returned an empty response.")
            return text
        except UpstreamServiceError:
            raise
        except Exception as exc:  # SDK raises a variety of provider errors
            logger.error("Gemini generation failed: %s", exc)
            raise UpstreamServiceError("Gemini request failed.") from exc


class OpenAIClient(LLMClient):
    provider = LLMProvider.OPENAI.value

    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        if not settings.openai_api_key:
            raise ConfigurationError("OPENAI_API_KEY is not configured.")
        self._client = client
        self._base_url = settings.openai_base_url.rstrip("/")
        self._api_key = settings.openai_api_key
        self.model = settings.openai_model

    async def generate(self, prompt: str, *, system: str | None = None) -> str:
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        try:
            response = await self._client.post(
                f"{self._base_url}/chat/completions",
                headers={"Authorization": f"Bearer {self._api_key}"},
                json={"model": self.model, "messages": messages, "temperature": 0.4},
            )
            response.raise_for_status()
            data = response.json()
            text = data["choices"][0]["message"]["content"].strip()
            if not text:
                raise UpstreamServiceError("LLM returned an empty response.")
            return text
        except (httpx.HTTPError, KeyError, IndexError) as exc:
            logger.error("OpenAI-compatible request failed: %s", exc)
            raise UpstreamServiceError("LLM request failed.") from exc


class OllamaClient(LLMClient):
    """Local LLM via Ollama's OpenAI-compatible API (no API key required).

    Ollama serves an OpenAI-compatible endpoint at ``/v1/chat/completions``.
    Because local inference can be slow (especially on CPU), requests use a
    generous timeout that overrides the shared client's default.
    """

    provider = LLMProvider.OLLAMA.value

    # Local generation can take a while; don't let the global 20s cap abort it.
    _REQUEST_TIMEOUT = 300.0

    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self._client = client
        self._base_url = settings.ollama_base_url.rstrip("/")
        self.model = settings.ollama_model

    async def generate(self, prompt: str, *, system: str | None = None) -> str:
        messages = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})

        try:
            response = await self._client.post(
                f"{self._base_url}/chat/completions",
                json={"model": self.model, "messages": messages, "temperature": 0.2},
                timeout=self._REQUEST_TIMEOUT,
            )
            response.raise_for_status()
            data = response.json()
            text = data["choices"][0]["message"]["content"].strip()
            if not text:
                raise UpstreamServiceError("Ollama returned an empty response.")
            return text
        except httpx.ConnectError as exc:
            logger.error("Could not reach Ollama at %s: %s", self._base_url, exc)
            raise UpstreamServiceError(
                f"Could not connect to Ollama at {self._base_url}. "
                "Is `ollama serve` running and the model pulled?"
            ) from exc
        except (httpx.HTTPError, KeyError, IndexError) as exc:
            logger.error("Ollama request failed: %s", exc)
            raise UpstreamServiceError("Ollama request failed.") from exc


def build_llm_client(settings: Settings, http_client: httpx.AsyncClient) -> LLMClient:
    """Instantiate the configured LLM client."""
    if settings.llm_provider == LLMProvider.GEMINI:
        return GeminiClient(settings)
    if settings.llm_provider == LLMProvider.OPENAI:
        return OpenAIClient(settings, http_client)
    if settings.llm_provider == LLMProvider.OLLAMA:
        return OllamaClient(settings, http_client)
    raise ConfigurationError(f"Unsupported LLM provider: {settings.llm_provider}")
