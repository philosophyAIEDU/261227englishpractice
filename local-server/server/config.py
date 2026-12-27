from dataclasses import dataclass, field
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent


@dataclass
class Config:
    port: int = 8765
    site_url: str = "http://localhost:5173"
    allowed_origins: list[str] = field(default_factory=lambda: ["http://localhost:5173"])
    stt_model: str = "small.en"
    stt_device: str = "cpu"
    stt_compute_type: str = "int8"
    chat_model: str = "qwen3.5:4b"
    ollama_url: str = "http://127.0.0.1:11434"
    keep_alive: str = "30m"
    tts_voice: str = "af_heart"
    tts_device: str = "cpu"


def load_config(path: Path = ROOT / "config.yaml") -> Config:
    raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    base = Config()
    stt, chat, tts = raw.get("stt") or {}, raw.get("chat") or {}, raw.get("tts") or {}
    return Config(
        port=int(raw.get("port", base.port)),
        site_url=raw.get("site_url", base.site_url),
        allowed_origins=[str(o).rstrip("/") for o in raw.get("allowed_origins") or base.allowed_origins],
        stt_model=stt.get("model", base.stt_model),
        stt_device=stt.get("device", base.stt_device),
        stt_compute_type=stt.get("compute_type", base.stt_compute_type),
        chat_model=chat.get("model", base.chat_model),
        ollama_url=str(chat.get("ollama_url", base.ollama_url)).rstrip("/"),
        keep_alive=chat.get("keep_alive", base.keep_alive),
        tts_voice=tts.get("voice", base.tts_voice),
        tts_device=tts.get("device", base.tts_device),
    )
