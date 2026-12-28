# AI라는 날개: 작업 규칙

영어 말하기 연습 사이트. React + TypeScript + Vite 정적 사이트와, 쓰는 사람의 PC에서 도는 FastAPI 로컬 서버(`local-server/`)로 이루어져 있다.

## 바꾸면 안 되는 것

- **AI가 학습자 대신 말하지 않는다.** 순서는 언제나 학습자가 말하기 → 피드백 → AI 없이 다시 말하기. 힌트는 눌러야 열리고, ⑥에서는 다시 말하기 전까지 피드백과 첫 받아쓰기를 가린다.
- 회원가입, 로그인, 서버 DB, 분석 추적을 넣지 않는다. 녹음과 대화를 밖으로 보내지 않는다.
- 유료 API 키 입력을 넣지 않는다. 나중을 위해 `src/ai/providers/`에 인터페이스만 나눠 두었다.
- 모델 이름, 버전, 라이선스는 `src/config/models.ts`에, 가격은 `content/pricing-example.json`에만 둔다.
- "발음 점수", "원어민 수준 %" 같은 점수와 효과를 단정하는 문구를 쓰지 않는다.
- 연구 수치나 인용을 지어내지 않는다. 필요하면 `TODO(출처)`로 남긴다.
- 로컬 서버는 `127.0.0.1`에만 연다. 허용 주소는 배포 주소와 `http://localhost:5173`뿐이다. 임시 녹음은 바로 지우고, 대화 내용을 로그에 남기지 않는다.

## 화면

- 화면 글은 한국어이고 모두 `src/i18n/ko.ts`에 있다. 영어 문장은 `lang="en"`과 `.en` 클래스를 붙인다.
- 본문 17px 이상, 버튼 높이 44px 이상. 색만으로 뜻을 나누지 않고 아이콘이나 글을 함께 쓴다. 빈 화면에는 다음에 할 일을 적는다.
- 연습 화면은 `PracticeShell`을 쓴다: 무엇인지 → 어떻게 하는지 → 연습 → 저장 → 다음 단계.

## 알아 둘 것

- 사용자가 "연결 확인"을 누르기 전에는 `127.0.0.1`에 요청하지 않는다. Chrome이 첫 방문부터 권한 창을 띄우기 때문이다.
- 모델 파일은 동의 버튼을 눌러야 받는다.
- `@huggingface/transformers`와 `kokoro-js`는 버전을 고정했다. onnxruntime 실행 파일은 transformers에 든 것을 `#ort` 별칭으로 가져온다. 버전이 어긋나면 모델이 뜨지 않는다.
- COOP/COEP 헤더는 `vite.config.ts`, `vercel.json`, `netlify.toml` 세 곳에 있다. 함께 고친다.
- 기록 구조를 바꾸면 `src/db/migrations.ts`의 `SCHEMA_VERSION`을 올리고 같은 파일에 단계를 추가한다.
- 설정은 IndexedDB가 아니라 localStorage(`src/lib/prefs.ts`)에 있다. 모두 지우기는 둘 다 지워야 한다.
- 받아쓰기가 틀릴 수 있으므로, 학습자가 실제로 한 말이 아닌 피드백 항목은 `parseFeedback`이 버린다.
- espeak-ng(Kokoro의 발음 부품)는 한글이 들었거나 긴 폴더 경로에서 서버 프로세스를 통째로 끝내 버린다. `local-server/server/espeak_data.py`가 데이터를 짧은 영문 경로로 복사해 막는다. kokoro를 import하기 전에 불러야 한다.
- 설치는 `start.bat` 하나로 끝난다. `.venv/installed.txt`가 없으면 `install.bat auto`를 부르고, 실제 일은 `server/install.py`가 한다(표준 라이브러리만 쓴다). 배치 파일의 괄호 묶음 안에서 경로를 펼치지 않는다. 폴더 이름에 괄호가 있으면 깨진다.
- `package-lock.json`은 npm 11로 만들었다. npm 10은 이 의존성 묶음을 새로 풀다가 멈춘다. `npm ci`는 npm 10에서도 된다.

## 확인

```bash
npm run build && npm test && npm run e2e -- --trace off
```

`local-server`에서 `pytest`. 배포 주소를 바꾸면 `local-server/config.yaml`도 바꾼다.
