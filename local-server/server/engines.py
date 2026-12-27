"""음성 인식(Faster Whisper)과 음성 합성(Kokoro). 무거운 패키지는 실제로 불러올 때만 import한다."""

import io
import threading
from typing import Any

import numpy as np

from .config import Config

SAMPLE_RATE_TTS = 24000


class Engine:
    """서버가 켜질 때 뒤에서 모델을 읽어 두고, 진행 상태를 /health에 알려 준다."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.state = "loading"
        self.detail: str | None = None
        # 모델 하나를 여러 요청이 동시에 쓰면 CPU가 서로 밀려 모두 느려진다.
        self.lock = threading.Lock()

    def load(self) -> None:
        raise NotImplementedError

    def load_safely(self) -> None:
        try:
            self.load()
            self.state = "ready"
        except Exception as error:  # noqa: BLE001 - 어떤 이유로 실패하든 서버는 켜져 있어야 상태를 보여 줄 수 있다.
            self.state = "error"
            self.detail = f"{type(error).__name__}: {error}"[:300]
            print(f"[오류] {self.name} 모델을 불러오지 못했어요: {self.detail}")

    def status(self) -> dict[str, Any]:
        return {"state": self.state, "name": self.name, "detail": self.detail}


class WhisperEngine(Engine):
    def __init__(self, config: Config) -> None:
        super().__init__(config.stt_model)
        self.config = config
        self.model: Any = None

    def load(self) -> None:
        from faster_whisper import WhisperModel

        self.model = WhisperModel(self.config.stt_model, device=self.config.stt_device, compute_type=self.config.stt_compute_type)

    def transcribe(self, path: str) -> dict[str, Any]:
        with self.lock:
            # vad_filter는 조용한 녹음에서 Whisper가 없는 말을 지어내는 일을 줄여 준다.
            segments, info = self.model.transcribe(path, language="en", vad_filter=True, beam_size=5)
            items = [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()} for s in segments]
        return {"text": " ".join(i["text"] for i in items), "segments": items, "durationSec": round(info.duration, 2)}


class KokoroEngine(Engine):
    def __init__(self, config: Config) -> None:
        super().__init__("Kokoro-82M")
        self.config = config
        self.pipelines: dict[str, Any] = {}

    def _pipeline(self, lang: str) -> Any:
        if lang not in self.pipelines:
            from .espeak_data import prepare_espeak

            if not self.pipelines:
                prepare_espeak()
            from kokoro import KPipeline

            shared = next(iter(self.pipelines.values())).model if self.pipelines else True
            self.pipelines[lang] = KPipeline(lang_code=lang, repo_id="hexgrad/Kokoro-82M", model=shared, device=None if self.pipelines else self.config.tts_device)
        return self.pipelines[lang]

    def load(self) -> None:
        self.synthesize("Hello.", self.config.tts_voice, 1.0)

    def synthesize(self, text: str, voice: str, speed: float) -> bytes:
        with self.lock:
            chunks = [np.asarray(r.audio) for r in self._pipeline(voice[0])(text, voice=voice, speed=speed) if r.audio is not None]
        audio = np.concatenate(chunks) if chunks else np.zeros(SAMPLE_RATE_TTS // 10, dtype=np.float32)
        return to_wav(audio, SAMPLE_RATE_TTS)


def to_wav(audio: np.ndarray, rate: int) -> bytes:
    import wave

    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(rate)
        out.writeframes((np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes())
    return buffer.getvalue()
