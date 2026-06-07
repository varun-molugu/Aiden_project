# NEWS AI — Frontend

A modern, responsive React + Vite frontend for the **AI Newspaper** backend.
Browse top headlines by category and chat with an AI assistant whose answers are
grounded in live, cited news sources.

## Features

- 📰 **Newspaper-style homepage** — sticky header, editorial hero, card grid.
- 🗂️ **Category browsing** — click a category to load its top 3 headlines.
- 🖼️ **Rich article cards** — image, headline, description, source, date, and a
  "Read More" link that opens the original article in a new tab.
- 🤖 **Floating AI assistant** — bottom-right launcher opens a chat modal:
  ask questions, see the assistant's answer and the **sources** it cited.
- ⏳ **Loading, error, and empty states** everywhere (news + chat).
- 🌗 **Dark mode toggle** — remembers your choice and respects OS preference.
- 📱 **Fully responsive** — desktop, tablet, and mobile.

## Tech stack

React 19 · Vite 6 · Axios · Plain CSS with CSS variables (theming).

## Prerequisites

The FastAPI backend must be running (default `http://localhost:8000`).
From the project root:

```bash
python run.py
```

## Getting started

```bash
cd frontend
npm install
cp .env.example .env   # Windows: copy .env.example .env
npm run dev
```

Open <http://localhost:5173>.

In development the Vite proxy forwards `/api` → `http://localhost:8000`, so there
are no CORS issues and no backend URL to configure. To point at a deployed
backend instead, set `VITE_API_BASE_URL` in `.env` (see `.env.example`).

## Backend endpoints used

| Action | Method & path |
|--------|---------------|
| List categories | `GET /api/v1/news/categories` |
| Top headlines | `GET /api/v1/news/{category}/headlines?limit=3` |
| Ask the assistant | `POST /api/v1/chat/ask` `{ question, category? }` |

> **Categories note:** NewsAPI (and therefore the backend) supports
> `general, sports, technology, business, science, health, entertainment`.
> "Politics" / "International" from the original brief are not valid NewsAPI
> categories, so the nav uses the supported set (with *Top Stories* → `general`).

## Build for production

```bash
npm run build      # outputs to dist/
npm run preview    # preview the production build locally
```
