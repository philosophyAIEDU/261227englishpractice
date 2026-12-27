import asyncio
import os
import tempfile
import wave
from contextlib import asynccontextmanager
from typing import Any, Literal

from fastapi import FastAPI, File, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, Response, StreamingResponse
from pydantic import BaseModel, Field

from .config import ROOT, Config, load_config
from .engines import KokoroEngine, WhisperEngine
from .ollama import OllamaClient, OllamaError

VERSION = "1.0.0"
MAX_AUDIO_BYTES = 10 * 1024 * 1024
# 멀티파트 머리말 몫의 여유. 이보다 크면 본문을 다 받기 전에 거절한다.
MAX_BODY_BYTES = MAX_AUDIO_BYTES + 64 * 1024
MAX_AUDIO_SEC = 60
MAX_TEXT = 2000


class Message(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str = Field(min_length=1, max_length=MAX_TEXT)


class ChatRequest(BaseModel):
    mode: Literal["roleplay", "feedback", "sentence-check"]
    messages: list[Message] = Field(min_length=1, max_length=40)
    format: dict[str, Any] | None = None


class TtsRequest(BaseModel):
    text: str = Field(min_length=1, max_length=MAX_TEXT)
    # 목소리 이름은 파일 이름이 되므로 정해진 모양만 받는다.
    voice: str | None = Field(default=None, pattern=r"^[ab][fm]_[a-z]{2,20}$")
    speed: float = Field(default=1.0, ge=0.5, le=1.5)


def fail(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse({"code": code, "message": message}, status_code=status)


def wav_seconds(path: str) -> float | None:
    try:
        with wave.open(path, "rb") as f:
            return f.getnframes() / f.getframerate()
    except (wave.Error, EOFError, ZeroDivisionError):
        return None


def audio_seconds(path: str) -> float | None:
    seconds = wav_seconds(path)
    if seconds is not None:
        return seconds
    try:
        import av

        with av.open(path) as container:
            # 브라우저 녹음(webm)은 길이 정보가 비어 있을 때가 많아 직접 세어 본다.
            return sum(frame.samples / frame.sample_rate for frame in container.decode(audio=0))
    except Exception:  # noqa: BLE001 - 읽을 수 없는 파일은 모두 같은 안내로 처리한다.
        return None


def create_app(config: Config | None = None, stt: Any = None, tts: Any = None, ollama: Any = None) -> FastAPI:
    config = config or load_config()
    stt = stt or WhisperEngine(config)
    tts = tts or KokoroEngine(config)
    ollama = ollama or OllamaClient(config)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        tasks = [
            asyncio.create_task(asyncio.to_thread(stt.load_safely)),
            asyncio.create_task(asyncio.to_thread(tts.load_safely)),
            asyncio.create_task(ollama.warm_up()),
        ]
        yield
        for task in tasks:
            task.cancel()

    app = FastAPI(title="AI Wings Local Server", version=VERSION, lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    own = {f"http://127.0.0.1:{config.port}", f"http://localhost:{config.port}"}
    allowed = set(config.allowed_origins) | own

    @app.middleware("http")
    async def guard(request: Request, call_next):
        # CORS는 응답을 못 읽게 할 뿐 요청 자체는 실행된다. 모르는 사이트가 내 PC의 AI를 쓰지 못하게 여기서 끊는다.
        origin = request.headers.get("origin")
        if origin and origin not in allowed:
            return fail(403, "origin-blocked", "허용되지 않은 사이트예요. config.yaml의 allowed_origins를 확인해 주세요.")
        # DNS 리바인딩: 악성 도메인이 127.0.0.1을 가리키게 하는 공격을 Host 헤더로 막는다.
        if request.headers.get("host", "").rsplit(":", 1)[0] not in {"127.0.0.1", "localhost"}:
            return fail(403, "host-blocked", "이 PC에서만 접속할 수 있어요.")
        length = request.headers.get("content-length")
        if request.method == "POST":
            if length is None or not length.isdigit():
                return fail(411, "length-required", "파일 크기를 알 수 없어요.")
            if int(length) > MAX_BODY_BYTES:
                return fail(413, "too-large", "파일이 너무 커요. 10MB까지 보낼 수 있어요.")
        response = await call_next(request)
        # Chrome은 Private Network Access를 Local Network Access(허용 창)로 바꿨지만, 예전 방식의 브라우저를 위해 남겨 둔다.
        if request.headers.get("access-control-request-private-network") == "true":
            response.headers["Access-Control-Allow-Private-Network"] = "true"
        # 사이트가 교차 출처 격리(COEP)를 쓰므로 응답이 다른 출처에서 쓰여도 된다고 밝혀야 한다.
        response.headers["Cross-Origin-Resource-Policy"] = "cross-origin"
        return response

    # 나중에 더한 미들웨어가 바깥쪽이다. CORS가 바깥에 있어야 오류 응답도 사이트가 읽을 수 있다.
    app.add_middleware(CORSMiddleware, allow_origins=sorted(allowed), allow_methods=["GET", "POST"], allow_headers=["Content-Type"], allow_private_network=True)

    @app.exception_handler(RequestValidationError)
    async def invalid(_: Request, error: RequestValidationError):
        # 기본 응답은 입력값을 그대로 돌려주므로 대화 내용이 새지 않게 바꾼다.
        too_long = any(e.get("type") in {"string_too_long", "too_long"} for e in error.errors())
        return fail(413, "too-large", "글이 너무 길어요. 2,000자까지 보낼 수 있어요.") if too_long else fail(422, "bad-request", "요청 형식이 올바르지 않아요.")

    @app.get("/health")
    async def health():
        return {"version": VERSION, "models": {"stt": stt.status(), "chat": await ollama.status(), "tts": tts.status()}}

    @app.post("/stt")
    async def speech_to_text(audio: UploadFile = File(...)):
        if stt.state != "ready":
            return fail(503, "not-ready", "음성 인식 모델을 준비하고 있어요.")
        data = await audio.read(MAX_AUDIO_BYTES + 1)
        if len(data) > MAX_AUDIO_BYTES:
            return fail(413, "too-large", "파일이 너무 커요. 10MB까지 보낼 수 있어요.")
        handle, path = tempfile.mkstemp(suffix=".audio")
        try:
            with os.fdopen(handle, "wb") as f:
                f.write(data)
            seconds = await run_in_threadpool(audio_seconds, path)
            if seconds is None:
                return fail(400, "bad-audio", "읽을 수 없는 녹음 파일이에요.")
            if seconds > MAX_AUDIO_SEC + 1:
                return fail(413, "too-long", "녹음은 60초까지 보낼 수 있어요.")
            return await run_in_threadpool(stt.transcribe, path)
        except Exception as error:  # noqa: BLE001
            print(f"[오류] 음성 인식 실패: {type(error).__name__}")
            return fail(500, "stt-failed", "음성을 글자로 바꾸지 못했어요.")
        finally:
            os.unlink(path)

    @app.post("/tts")
    async def text_to_speech(body: TtsRequest):
        if tts.state != "ready":
            return fail(503, "not-ready", "목소리 모델을 준비하고 있어요.")
        try:
            wav = await run_in_threadpool(tts.synthesize, body.text, body.voice or config.tts_voice, body.speed)
        except Exception as error:  # noqa: BLE001
            print(f"[오류] 음성 합성 실패: {type(error).__name__}")
            return fail(500, "tts-failed", "소리를 만들지 못했어요.")
        return Response(wav, media_type="audio/wav")

    @app.post("/chat")
    async def chat(body: ChatRequest):
        messages = [m.model_dump() for m in body.messages]
        try:
            if body.mode == "roleplay":
                return StreamingResponse(await ollama.stream(messages), media_type="text/plain; charset=utf-8")
            return {"content": await ollama.complete(messages, body.format)}
        except OllamaError as error:
            text = {
                "ollama-offline": "Ollama가 켜져 있지 않아요.",
                "model-missing": f"모델이 없어요. ollama pull {config.chat_model} 을 실행해 주세요.",
            }.get(error.code, "AI가 답을 만들지 못했어요.")
            return fail(502, error.code, text)

    site = ROOT / "app"
    if (site / "index.html").exists():

        @app.get("/")
        async def root():
            return RedirectResponse("/app/")

        @app.get("/app/{path:path}")
        async def serve_site(path: str):
            target = (site / path).resolve()
            inside = target.is_relative_to(site.resolve()) and target.is_file()
            headers = {"Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "credentialless"}
            return FileResponse(target if inside else site / "index.html", headers=headers)

    return app
