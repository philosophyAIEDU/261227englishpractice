"""설치를 한 번에 끝낸다. install.bat이 Python을 찾은 뒤 부른다. 아직 아무 패키지도 없으므로 표준 라이브러리만 쓴다."""

import os
import re
import shutil
import subprocess
import sys
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OLLAMA_PAGE = "https://ollama.com/download"


def venv_python(root: Path) -> Path:
    return root / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def marker(root: Path) -> Path:
    """설치가 끝까지 된 폴더에만 있는 파일. start.bat도 이 파일을 본다."""
    return root / ".venv" / "installed.txt"


def chat_model(root: Path) -> str:
    text = (root / "config.yaml").read_text(encoding="utf-8")
    found = re.search(r"^chat:\s*\n(?:[ \t]+.*\n)*?[ \t]+model:\s*[\"']?([^\"'\s#]+)", text, re.MULTILINE)
    return found.group(1) if found else "qwen3.5:4b"


def run(command: list[str]) -> bool:
    try:
        return subprocess.run(command, check=False).returncode == 0
    except OSError:
        return False


def install_packages(root: Path) -> bool:
    python = venv_python(root)
    if not python.exists():
        try:
            venv.create(root / ".venv", with_pip=True)
        except (OSError, subprocess.CalledProcessError) as error:
            print(f"  {error}")
            return False
    marker(root).unlink(missing_ok=True)
    run([str(python), "-m", "pip", "install", "--upgrade", "pip", "--quiet"])
    if not run([str(python), "-m", "pip", "install", "-r", str(root / "requirements.txt")]):
        return False
    shutil.copyfile(root / "requirements.txt", marker(root))
    return True


def find_ollama() -> str | None:
    # 방금 설치했다면 이 창의 PATH에는 아직 없으므로 설치 폴더도 찾아본다.
    installed = Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "Ollama" / "ollama.exe"
    return shutil.which("ollama") or (str(installed) if installed.is_file() else None)


def install_ollama() -> str | None:
    if shutil.which("winget"):
        run(["winget", "install", "-e", "--id", "Ollama.Ollama", "--accept-package-agreements", "--accept-source-agreements"])
    return find_ollama()


def has_model(ollama: str, model: str) -> bool:
    try:
        listed = subprocess.run([ollama, "list"], capture_output=True, text=True, encoding="utf-8", errors="replace", check=False)
    except OSError:
        return False
    return any(line.split()[:1] == [model] for line in listed.stdout.splitlines())


def main(root: Path = ROOT) -> int:
    print("\n  [2/4] 듣기(Whisper)와 목소리(Kokoro) 프로그램을 설치해요. 가장 오래 걸리는 단계예요. 창을 닫지 마세요.\n")
    if not install_packages(root):
        print("\n  [오류] 설치하다가 멈췄어요. 인터넷 연결과 디스크 공간(15GB)을 확인하고 start.bat을 다시 실행해 주세요.")
        print("   이어서 설치돼요. 계속 안 되면 이 폴더를 C:\\ai-wings처럼 짧은 곳으로 옮긴 뒤 .venv 폴더를 지우고 다시 해 보세요.")
        return 1

    print("\n  [3/4] 대화 AI를 돌리는 Ollama를 확인해요.")
    ollama = find_ollama() or install_ollama()
    if ollama is None:
        print(f"\n  [안내] Ollama를 자동으로 설치하지 못했어요. {OLLAMA_PAGE} 에서 받아 설치한 뒤 install.bat을 다시 실행해 주세요.")
        print("   듣기와 목소리는 설치됐어요.")
        return 2

    model = chat_model(root)
    print(f"\n  [4/4] 대화 AI({model})를 받아요.")
    if not has_model(ollama, model) and not run([ollama, "pull", model]):
        print("\n  [안내] 대화 AI를 받지 못했어요. Ollama를 켜고 인터넷을 확인한 뒤 install.bat을 다시 실행해 주세요.")
        print("   듣기와 목소리는 설치됐어요.")
        return 2

    print("\n  설치가 끝났어요!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
