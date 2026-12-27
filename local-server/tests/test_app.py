import io
import json
import os
import wave

import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient

from server.app import MAX_AUDIO_BYTES, create_app
from server.config import Config, load_config
from server.engines import to_wav
from server.ollama import OllamaClient

SITE = "https://site.example"


class FakeStt:
    state = "ready"
    paths: list[str] = []

    def load_safely(self): ...
    def status(self):
        return {"state": self.state, "name": "small.en", "detail": None}

    def transcribe(self, path):
        assert os.path.exists(path)
        self.paths.append(path)
        return {"text": "Hello there.", "segments": [{"start": 0, "end": 1, "text": "Hello there."}], "durationSec": 1.0}


class FakeTts(FakeStt):
    def synthesize(self, text, voice, speed):
        return to_wav(np.zeros(2400, dtype=np.float32), 24000)


class Ollama:
    """가짜 Ollama. 받은 요청을 기록한다."""

    def __init__(self, models=("qwen3.5:4b",), reject_think=False):
        self.models, self.reject_think, self.bodies = models, reject_think, []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        if request.url.path == "/api/tags":
            return httpx.Response(200, json={"models": [{"name": m} for m in self.models]})
        body = json.loads(request.content)
        if not body["messages"]:
            return httpx.Response(200, json={})
        self.bodies.append(body)
        if body["model"] not in self.models:
            return httpx.Response(404, json={"error": "model not found"})
        if self.reject_think and "think" in body:
            return httpx.Response(400, json={"error": "model does not support thinking"})
        if body["stream"]:
            lines = [{"message": {"content": "Nice to "}}, {"message": {"content": "meet you?"}, "done": True}]
            return httpx.Response(200, content="\n".join(json.dumps(x) for x in lines).encode())
        return httpx.Response(200, json={"message": {"content": '{"ok": true}'}})


@pytest.fixture
def make():
    clients = []

    def build(fake=None):
        config = Config(allowed_origins=[SITE])
        fake = fake or Ollama()
        app = create_app(config, FakeStt(), FakeTts(), OllamaClient(config, httpx.MockTransport(fake)))
        client = TestClient(app, base_url="http://127.0.0.1:8765")
        client.__enter__()
        clients.append(client)
        return client, fake

    yield build
    for c in clients:
        c.__exit__(None, None, None)


def wav(seconds=1.0, rate=16000):
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(b"\0\0" * int(rate * seconds))
    return buffer.getvalue()


def talk(mode="roleplay", content="Hi", **extra):
    return {"mode": mode, "messages": [{"role": "user", "content": content}], **extra}


def test_health(make):
    client, _ = make()
    models = client.get("/health").json()["models"]
    assert {k: v["state"] for k, v in models.items()} == {"stt": "ready", "chat": "ready", "tts": "ready"}


def test_health_reports_missing_model(make):
    client, _ = make(Ollama(models=()))
    assert client.get("/health").json()["models"]["chat"]["state"] == "missing"


def test_stt_returns_text_and_deletes_file(make):
    client, _ = make()
    res = client.post("/stt", files={"audio": ("a.wav", wav())})
    assert res.status_code == 200 and res.json()["text"] == "Hello there."
    assert not os.path.exists(FakeStt.paths[-1])


def test_stt_limits(make):
    client, _ = make()
    assert client.post("/stt", files={"audio": ("a.wav", wav(63))}).json()["code"] == "too-long"
    assert client.post("/stt", files={"audio": ("a.wav", b"x" * (MAX_AUDIO_BYTES + 1))}).status_code == 413
    assert client.post("/stt", files={"audio": ("a.wav", b"x" * (MAX_AUDIO_BYTES * 2))}).status_code == 413
    assert client.post("/stt", files={"audio": ("a.wav", b"not audio")}).status_code == 400


def test_tts(make):
    client, _ = make()
    res = client.post("/tts", json={"text": "Hello", "voice": "af_heart", "speed": 0.85})
    assert res.headers["content-type"] == "audio/wav" and res.content[:4] == b"RIFF"
    assert client.post("/tts", json={"text": "a" * 2001}).status_code == 413
    assert client.post("/tts", json={"text": "a", "voice": "../../x"}).status_code == 422


def test_chat_streams_without_thinking(make):
    client, fake = make()
    assert client.post("/chat", json=talk()).text == "Nice to meet you?"
    assert fake.bodies[-1]["think"] is False


def test_chat_json_mode_passes_schema(make):
    client, fake = make()
    assert client.post("/chat", json=talk("feedback", format={"type": "object"})).json() == {"content": '{"ok": true}'}
    assert fake.bodies[-1]["format"] == {"type": "object"} and fake.bodies[-1]["stream"] is False


def test_chat_retries_when_model_has_no_think_option(make):
    client, fake = make(Ollama(reject_think=True))
    assert client.post("/chat", json=talk()).text == "Nice to meet you?"
    assert client.post("/chat", json=talk("feedback")).status_code == 200
    assert ["think" in b for b in fake.bodies] == [True, False, False]


def test_chat_model_missing(make):
    client, _ = make(Ollama(models=("other:latest",)))
    res = client.post("/chat", json=talk())
    assert res.status_code == 502 and res.json()["code"] == "model-missing"


def test_long_text_is_rejected_without_echo(make):
    client, _ = make()
    res = client.post("/chat", json=talk(content="secret" * 400))
    assert res.status_code == 413 and "secret" not in res.text


def test_cors_allows_only_known_sites(make):
    client, fake = make()
    ok = client.get("/health", headers={"Origin": SITE})
    assert ok.headers["access-control-allow-origin"] == SITE
    before = len(fake.bodies)
    bad = client.post("/chat", json=talk(), headers={"Origin": "https://evil.example"})
    assert bad.status_code == 403 and "access-control-allow-origin" not in bad.headers
    assert len(fake.bodies) == before


def test_error_responses_are_readable_by_the_site(make):
    client, _ = make()
    res = client.post("/tts", json={"text": "a" * 2001}, headers={"Origin": SITE})
    assert res.headers["access-control-allow-origin"] == SITE


def test_preflight(make):
    client, _ = make()
    headers = {"Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type", "Access-Control-Request-Private-Network": "true"}
    good = client.options("/chat", headers={"Origin": SITE, **headers})
    assert good.status_code == 200 and good.headers["access-control-allow-private-network"] == "true"
    assert client.options("/chat", headers={"Origin": "https://evil.example", **headers}).status_code in (400, 403)


def test_foreign_host_header_is_blocked(make):
    client, _ = make()
    assert client.get("/health", headers={"Host": "evil.example:8765"}).status_code == 403


def test_shipped_config_is_valid():
    config = load_config()
    assert config.port == 8765 and config.site_url in config.allowed_origins
