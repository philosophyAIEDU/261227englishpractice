"""Ollama 호출. 기본 /api/chat만 쓴다. OpenAI 호환 주소(/v1)는 think 설정을 무시한다."""

import json
from collections.abc import AsyncIterator
from typing import Any

import httpx

from .config import Config


class OllamaError(Exception):
    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


class OllamaClient:
    def __init__(self, config: Config, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self.config = config
        # trust_env=False: 회사 프록시 설정이 있는 PC에서도 내 PC 안의 Ollama로 바로 연결한다.
        self.http = httpx.AsyncClient(base_url=config.ollama_url, timeout=httpx.Timeout(180, connect=3), transport=transport, trust_env=False)
        self.supports_think = True
        self.warm = False

    async def status(self) -> dict[str, Any]:
        name = self.config.chat_model
        try:
            tags = (await self.http.get("/api/tags", timeout=3)).raise_for_status().json()
        except (httpx.HTTPError, ValueError):
            return {"state": "error", "name": name, "detail": "ollama-not-running"}
        names = {m.get("name", "") for m in tags.get("models", [])}
        wanted = name if ":" in name else f"{name}:latest"
        if wanted not in names:
            return {"state": "missing", "name": name, "detail": "model-not-pulled"}
        return {"state": "ready" if self.warm else "loading", "name": name, "detail": None}

    async def warm_up(self) -> None:
        """빈 요청을 보내 모델을 GPU에 미리 올린다. 실패해도 첫 대화가 조금 느려질 뿐이다."""
        try:
            await self.http.post("/api/chat", json={"model": self.config.chat_model, "messages": [], "keep_alive": self.config.keep_alive})
        except httpx.HTTPError:
            pass
        self.warm = True

    def _body(self, messages: list[dict[str, str]], stream: bool, fmt: Any) -> dict[str, Any]:
        body: dict[str, Any] = {
            "model": self.config.chat_model,
            "messages": messages,
            "stream": stream,
            "keep_alive": self.config.keep_alive,
            "options": {"temperature": 0.7 if stream else 0.2, "num_predict": 200 if stream else 900, "num_ctx": 8192},
        }
        if self.supports_think:
            # 생각 단계를 켜 두면 답이 나오기까지 수십 초가 걸려 대화가 끊긴다.
            body["think"] = False
        if fmt is not None:
            body["format"] = fmt
        return body

    async def stream(self, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        request = self.http.build_request("POST", "/api/chat", json=self._body(messages, True, None))
        response = await self._send(request)
        if await self._rejects_think(response):
            response = await self._send(self.http.build_request("POST", "/api/chat", json=self._body(messages, True, None)))
        await self._check(response)
        return self._tokens(response)

    async def _tokens(self, response: httpx.Response) -> AsyncIterator[str]:
        try:
            async for line in response.aiter_lines():
                if line.strip() and (token := json.loads(line).get("message", {}).get("content", "")):
                    yield token
        finally:
            await response.aclose()

    async def complete(self, messages: list[dict[str, str]], fmt: Any) -> str:
        response = await self._send(self.http.build_request("POST", "/api/chat", json=self._body(messages, False, fmt)))
        if await self._rejects_think(response):
            response = await self._send(self.http.build_request("POST", "/api/chat", json=self._body(messages, False, fmt)))
        await self._check(response)
        await response.aread()
        return response.json().get("message", {}).get("content", "")

    async def _send(self, request: httpx.Request) -> httpx.Response:
        try:
            return await self.http.send(request, stream=True)
        except httpx.HTTPError as error:
            raise OllamaError("ollama-offline") from error

    async def _rejects_think(self, response: httpx.Response) -> bool:
        """생각 기능이 없는 모델로 바꾸면 think 항목 자체를 거절할 수 있다."""
        if response.status_code != 400 or not self.supports_think:
            return False
        if b"think" not in (await response.aread()):
            return False
        self.supports_think = False
        return True

    async def _check(self, response: httpx.Response) -> None:
        if response.status_code == 404:
            await response.aclose()
            raise OllamaError("model-missing")
        if response.status_code >= 400:
            await response.aclose()
            raise OllamaError("ollama-failed")
