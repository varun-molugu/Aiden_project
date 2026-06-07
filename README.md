# AI Newspaper — Backend API

A production-ready Python backend for an AI-powered newspaper. Readers browse
news by category, see the top headlines for a category, and ask an AI assistant
questions that are answered using **live** news articles.

Built with **FastAPI**, **NewsAPI**, and a pluggable LLM layer (**Gemini**
preferred, any **OpenAI-compatible** endpoint supported).

> Backend only — there is no frontend in this repository.

---

## Features

- **Browse categories** — list the supported news categories.
- **Top headlines** — the top *N* (default 3) headlines + descriptions per category.
- **AI assistant** — ask free-text questions, grounded in live articles.
- **Summarise a category** — AI-generated digest of a category's headlines.
- Clean architecture (config / models / services / routes), async throughout,
  in-memory TTL caching, retry-with-backoff on upstream calls, structured
  logging, consistent JSON error envelopes, and OpenAPI docs.

---

## Architecture

```
app/
├── main.py              # App factory, lifespan, middleware, router wiring
├── dependencies.py      # FastAPI dependency providers (DI)
├── core/
│   ├── config.py        # Typed settings (pydantic-settings)
│   ├── logging.py       # Logging configuration
│   └── exceptions.py    # Domain errors + JSON exception handlers
├── models/
│   ├── news.py          # Category / Article / Headlines schemas
│   └── chat.py          # Chat & summarise request/response schemas
├── services/
│   ├── cache.py         # asyncio-safe TTL cache
│   ├── news_service.py  # NewsAPI client (httpx + retries + caching)
│   ├── llm.py           # LLMClient interface, Gemini & OpenAI clients
│   └── ai_service.py    # Orchestrates news context + LLM prompts
└── routes/
    ├── health.py        # /health
    ├── news.py          # /news/*
    └── chat.py          # /chat/*
```

**Layering:** routes depend on services via DI; services depend on models and
external clients; `core` holds cross-cutting config/logging/errors. Swapping the
LLM provider or the cache backend touches only the services layer.

---

## Getting started

### 1. Prerequisites
- Python 3.11+
- A [NewsAPI](https://newsapi.org) key
- A [Gemini API key](https://aistudio.google.com/app/apikey) *(or an OpenAI-compatible key)*

### 2. Install

```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Configure

```bash
cp .env.example .env      # Windows: copy .env.example .env
```

Then edit `.env` and set at least:

```env
NEWS_API_KEY=your_real_newsapi_key
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_real_gemini_key
```

To use an OpenAI-compatible provider instead, set `LLM_PROVIDER=openai` and fill
in `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL`.

> If no LLM key is configured, the news-browsing endpoints still work; only the
> AI endpoints return a clear configuration error.

### 4. Run

```bash
python run.py
# or directly:
uvicorn app.main:app --reload
```

- API root: <http://localhost:8000/>
- Swagger UI: <http://localhost:8000/docs>
- ReDoc: <http://localhost:8000/redoc>

For production:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

---

## API reference

All endpoints are under the `/api/v1` prefix.

### Health
`GET /api/v1/health` → service status, version, environment.

### News
`GET /api/v1/news/categories` → list of selectable categories.

`GET /api/v1/news/{category}/headlines?limit=3` → top headlines for a category.
`category` ∈ `business | entertainment | general | health | science | sports | technology`.

```json
{
  "category": "technology",
  "count": 3,
  "articles": [
    {
      "title": "…",
      "description": "…",
      "url": "https://…",
      "image_url": "https://…",
      "source": "The Verge",
      "author": "…",
      "published_at": "2026-06-06T10:00:00Z"
    }
  ]
}
```

### AI assistant
`POST /api/v1/chat/ask`

```json
{
  "question": "What's happening with AI regulation?",
  "category": "technology",
  "query": "AI regulation"
}
```
`category` and `query` are optional; either is used to pull live articles that
ground the answer. Response includes the `answer`, the `model`/`provider` used,
and the `sources` consulted.

`POST /api/v1/chat/summarize`

```json
{ "category": "business", "style": "bullet points" }
```
Returns an AI-generated digest of that category's top headlines plus the
underlying articles.

### Error format
All errors share one envelope:

```json
{ "error": { "code": "upstream_error", "message": "…", "detail": "…" } }
```

| HTTP | code | meaning |
|------|------|---------|
| 400  | `invalid_input`      | bad caller input |
| 404  | `not_found`          | resource missing |
| 422  | `validation_error`   | request schema validation failed |
| 500  | `configuration_error`| a required key/setting is missing |
| 502  | `upstream_error`     | NewsAPI or the LLM failed |

---

## Configuration reference

See [`.env.example`](.env.example) for all variables. Key ones:

| Variable | Default | Description |
|----------|---------|-------------|
| `NEWS_API_KEY` | — | NewsAPI key (required for news) |
| `NEWS_HEADLINES_COUNT` | `3` | Default headlines per category |
| `NEWS_DEFAULT_COUNTRY` | `us` | Country for top-headlines |
| `LLM_PROVIDER` | `gemini` | `gemini` or `openai` |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | — / `gemini-1.5-flash` | Gemini config |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | — | OpenAI-compatible config |
| `CACHE_TTL_SECONDS` | `300` | News cache lifetime |
| `CORS_ORIGINS` | `*` | Comma-separated allowed origins |
| `HTTP_TIMEOUT_SECONDS` / `HTTP_MAX_RETRIES` | `20` / `3` | Upstream HTTP behaviour |

---

## Notes & next steps

- The in-memory cache is per-process. For multi-worker / multi-instance
  deployments, replace `TTLCache` with Redis behind the same async interface.
- Add rate limiting (e.g. `slowapi`) and auth before exposing publicly.
- NewsAPI's free tier restricts `country`+`category` combinations and is
  limited to development use; check your plan for production constraints.
