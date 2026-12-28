from pathlib import Path

import pytest

from server import install

CONFIG = 'stt:\n  model: "small.en"\nchat:\n  # 설명\n  model: "qwen3.5:4b"\n  keep_alive: "30m"\n'


@pytest.fixture
def root(tmp_path: Path, monkeypatch) -> Path:
    (tmp_path / "config.yaml").write_text(CONFIG, encoding="utf-8")
    (tmp_path / "requirements.txt").write_text("x==1")
    install.venv_python(tmp_path).parent.mkdir(parents=True)
    install.venv_python(tmp_path).touch()
    return tmp_path


@pytest.fixture
def calls(monkeypatch) -> list[list[str]]:
    seen: list[list[str]] = []
    monkeypatch.setattr(install, "run", lambda command: seen.append(command) or True)
    monkeypatch.setattr(install, "find_ollama", lambda: "ollama")
    monkeypatch.setattr(install, "has_model", lambda *_: False)
    return seen


def test_shipped_config_model():
    assert install.chat_model(install.ROOT) == "qwen3.5:4b"


def test_full_install(root, calls):
    assert install.main(root) == 0
    assert calls[-1] == ["ollama", "pull", "qwen3.5:4b"]
    assert install.marker(root).read_text() == "x==1"


def test_existing_model_is_not_downloaded_again(root, calls, monkeypatch):
    monkeypatch.setattr(install, "has_model", lambda *_: True)
    assert install.main(root) == 0
    assert not any("pull" in c for c in calls)


def test_failed_packages_leave_no_marker(root, calls, monkeypatch):
    install.marker(root).write_text("old")
    monkeypatch.setattr(install, "run", lambda command: "-r" not in command)
    assert install.main(root) == 1
    assert not install.marker(root).exists()


def test_voice_still_works_without_ollama(root, calls, monkeypatch):
    monkeypatch.setattr(install, "find_ollama", lambda: None)
    monkeypatch.setattr(install, "install_ollama", lambda: None)
    assert install.main(root) == 2
    assert install.marker(root).exists()


def test_has_model_matches_whole_name(monkeypatch):
    class Listed:
        stdout = "NAME ID SIZE\nqwen3.5:4b-extra abc 3 GB\nqwen3.5:9b abc 6 GB\n"

    monkeypatch.setattr(install.subprocess, "run", lambda *_a, **_k: Listed)
    assert not install.has_model("ollama", "qwen3.5:4b")
    assert install.has_model("ollama", "qwen3.5:9b")
