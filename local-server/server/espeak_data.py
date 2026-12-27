"""Kokoro가 쓰는 espeak-ng의 발음 데이터를 안전한 폴더에 둔다.

espeak-ng는 C 프로그램이라 Windows에서 한글이 든 경로를 열지 못하고, 약 160바이트가 넘는 경로도 받지 않는다.
이때 예외를 내지 않고 프로세스를 끝내 버려서(exit) 서버 전체가 꺼진다. 그래서 불러오기 전에 짧은 영문 경로로 복사해 둔다.
"""

import os
import shutil
import tempfile
from pathlib import Path

MAX_PATH_BYTES = 120


def is_safe(path: Path) -> bool:
    text = str(path)
    return text.isascii() and len(text) <= MAX_PATH_BYTES


def candidates() -> list[Path]:
    roots = [os.environ.get(name) for name in ("LOCALAPPDATA", "PROGRAMDATA", "PUBLIC")]
    return [Path(root) / "ai-wings" for root in [*roots, tempfile.gettempdir()] if root]


def safe_copy(source: Path, roots: list[Path], version: str) -> Path | None:
    """source를 그대로 써도 되면 source를, 아니면 복사한 폴더를 돌려준다. 둘 곳이 없으면 None."""
    if is_safe(source):
        return source
    for root in roots:
        target = root / f"espeak-{version}" / "espeak-ng-data"
        if not is_safe(target):
            continue
        if (target / "phontab").is_file():
            return target
        try:
            target.parent.mkdir(parents=True, exist_ok=True)
            # 복사하다 꺼져도 반쪽짜리 폴더를 쓰지 않도록, 다 복사한 뒤에 이름을 바꾼다.
            part = Path(tempfile.mkdtemp(dir=target.parent)) / "data"
            shutil.copytree(source, part)
            part.rename(target)
            part.parent.rmdir()
            return target
        except OSError:
            continue
    return None


def prepare_espeak() -> None:
    """kokoro를 import하기 전에 부른다."""
    from importlib.metadata import version

    import espeakng_loader

    data = safe_copy(Path(espeakng_loader.get_data_path()), candidates(), version("espeakng-loader"))
    if data is not None:
        espeakng_loader.get_data_path = lambda: str(data)
        return

    from misaki import espeak

    def unavailable(*_args: object, **_kwargs: object) -> None:
        raise RuntimeError("espeak-ng data path is not usable")

    # 사전에 없는 단어의 발음만 못 읽는다. 서버가 꺼지는 것보다 낫다.
    espeak.EspeakFallback = unavailable
    print("[안내] 발음 보조 파일을 둘 곳을 찾지 못했어요. 드문 단어는 건너뛰고 읽을 수 있어요.")
