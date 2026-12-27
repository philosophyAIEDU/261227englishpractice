import os
import socket
import sys
import threading
import time
import warnings
import webbrowser

import uvicorn

from .app import create_app
from .config import ROOT, load_config


def main() -> None:
    # 쓰는 데 지장이 없는 영어 경고가 진짜 오류를 가리지 않게 한다.
    os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
    warnings.filterwarnings("ignore", category=UserWarning)
    warnings.filterwarnings("ignore", category=FutureWarning)
    try:
        config = load_config()
    except Exception as error:  # noqa: BLE001
        print(f"[오류] config.yaml을 읽지 못했어요. 띄어쓰기와 따옴표를 확인해 주세요.\n{error}")
        sys.exit(1)
    with socket.socket() as probe:
        if probe.connect_ex(("127.0.0.1", config.port)) == 0:
            print(f"[안내] {config.port}번 포트가 이미 쓰이고 있어요. 서버가 이미 켜져 있는지 확인해 주세요.")
            sys.exit(1)
    offline_site = (ROOT / "app" / "index.html").exists()
    url = f"http://127.0.0.1:{config.port}/app/" if offline_site else config.site_url
    print("\n  AI라는 날개 로컬 서버를 켭니다. 이 창을 닫으면 서버가 꺼져요.")
    print("  처음 켤 때는 모델을 내려받느라 몇 분 걸릴 수 있어요.")
    print(f"  사이트: {url}\n")
    if "--no-browser" not in sys.argv:
        threading.Thread(target=lambda: (time.sleep(2), webbrowser.open(url)), daemon=True).start()
    # 접속 기록을 남기지 않는다. 127.0.0.1에만 열어 다른 기기에서는 접속할 수 없다.
    uvicorn.run(create_app(config), host="127.0.0.1", port=config.port, log_level="warning", access_log=False)


if __name__ == "__main__":
    main()
