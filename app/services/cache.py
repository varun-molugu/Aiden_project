"""A minimal asyncio-safe in-memory TTL cache.

Suitable for a single-process deployment to avoid hammering NewsAPI for
identical category requests. For multi-worker / multi-instance deployments,
swap this for Redis behind the same async interface.
"""
from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass
from typing import Any, Dict, Optional


@dataclass
class _Entry:
    value: Any
    expires_at: float


class TTLCache:
    def __init__(self, ttl_seconds: int) -> None:
        self._ttl = ttl_seconds
        self._store: Dict[str, _Entry] = {}
        self._lock = asyncio.Lock()

    async def get(self, key: str) -> Optional[Any]:
        async with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            if entry.expires_at < time.monotonic():
                self._store.pop(key, None)
                return None
            return entry.value

    async def set(self, key: str, value: Any) -> None:
        async with self._lock:
            self._store[key] = _Entry(
                value=value, expires_at=time.monotonic() + self._ttl
            )

    async def clear(self) -> None:
        async with self._lock:
            self._store.clear()
