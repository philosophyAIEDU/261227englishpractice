# AI라는 날개: 영어 실력 향상 프로젝트

AI가 대신 말해 주지 않는 영어 말하기 연습실입니다. 내가 먼저 말하고, 고칠 점을 받고, **마지막에는 AI 없이 다시 말합니다.** 유튜브 「필로소피 AI 교육」 시리즈와 함께 씁니다.

- 여섯 단계: 듣기 → 따라 말하기 → 스스로 만들기 → AI와 대화 → 피드백 → AI 없이 다시 말하기
- 회원가입, 서버 저장, 분석 추적이 없습니다. 녹음과 대화는 쓰는 사람의 브라우저와 PC 밖으로 나가지 않습니다.
- AI가 방문자의 브라우저나 PC에서 돌아가므로 운영자의 GPU 서버 비용이 없습니다.

| | 가벼운 모드 | 로컬 AI 모드 |
|---|---|---|
| 설치 | 없음 | Windows PC에 Python, Ollama, 로컬 서버 |
| 쓸 수 있는 것 | 듣기, 따라 말하기, 문장 만들기, 다시 말하기, 기록 | 왼쪽 전부 + AI 역할극 + AI 피드백 |

---

## 1. 사이트 주소로 배포하기

코드를 GitHub에 올려 두면 두 서비스 중 어느 쪽으로도 배포할 수 있습니다. 설정 파일(`vercel.json`, `netlify.toml`)이 들어 있어 값을 입력할 필요가 없습니다.

**Vercel**
1. [vercel.com](https://vercel.com)에 GitHub 계정으로 로그인합니다.
2. **Add New → Project**에서 이 저장소를 고르고 **Deploy**를 누릅니다.

**Netlify**
1. [netlify.com](https://www.netlify.com)에 GitHub 계정으로 로그인합니다.
2. **Add new site → Import an existing project**에서 이 저장소를 고르고 **Deploy**를 누릅니다.

배포한 다음에는 **주소를 꼭 알려 주세요.** `local-server/config.yaml`의 `site_url`과 `allowed_origins`에 새 주소를 넣어야 로컬 AI가 연결됩니다. 자세한 순서는 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)에 있습니다.

## 2. 로컬 서버 파일(zip) 나눠 주기

따로 할 일은 없습니다. 사이트를 배포할 때마다 `local-server/` 폴더가 zip으로 묶여 `/downloads/ai-wings-local-server.zip`에 올라가고, 설치 마법사의 내려받기 버튼이 이 파일을 가리킵니다.

GitHub Releases로도 나눠 주고 싶다면:
1. 배포된 사이트에서 zip을 내려받습니다.
2. GitHub 저장소 오른쪽 **Releases → Draft a new release**를 누릅니다.
3. **Choose a tag**에 `v0.1.0`처럼 버전을 적고, zip을 끌어다 놓은 뒤 **Publish release**를 누릅니다.

## 3. 내용 바꾸기

문장, 상황, 과제, 시리즈, FAQ는 모두 `content/` 폴더에 있습니다. GitHub 웹에서 파일을 열고 연필 아이콘을 눌러 고친 뒤 **Commit changes**를 누르면 다시 배포됩니다. 형식이 틀리면 배포가 멈추고 **어느 파일의 몇 번째 항목이 틀렸는지** 알려 줍니다. 그동안 기존 사이트는 그대로 열립니다.

| 하고 싶은 일 | 고칠 파일 |
|---|---|
| 유튜브 영상 주소 넣기 | `content/series.json`의 `youtubeUrl` |
| 쉐도잉 문장 추가 | `content/shadowing.json` |
| 역할극 상황 추가 | `content/situations.json` |
| 30초 과제 추가 | `content/challenges.json` |
| 요금 예시 채우기 | `content/pricing-example.json` |
| 화면 글 고치기 | `src/i18n/ko.ts` |
| 모델 바꾸기 | `src/config/models.ts` |

예시와 규칙은 [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md)에 있습니다.

## 4. 내 컴퓨터에서 돌려 보기

[Node.js](https://nodejs.org) 20.19 이상이 필요합니다.

```bash
npm ci
```
```bash
npm run dev
```

브라우저에서 `http://localhost:5173`을 엽니다.

| 명령 | 하는 일 |
|---|---|
| `npm run build` | 콘텐츠와 타입을 검사하고 `dist/`를 만듭니다 |
| `npm test` | 단위·화면 테스트 |
| `npm run e2e -- --trace off` | 실제 브라우저 테스트 (가짜 마이크) |
| `npm run build:local` | 로컬 서버가 직접 보여 주는 사이트를 `local-server/app`에 만듭니다 |

로컬 서버 테스트는 `local-server` 폴더에서 `pip install -r requirements-dev.txt` 뒤 `pytest`로 돌립니다.

## 문서

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): 배포와 주소 바꾸기
- [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md): 콘텐츠 추가
- [docs/MODEL_NOTES.md](docs/MODEL_NOTES.md): 모델 이름, 라이선스, 확인 날짜와 출처
- [docs/MANUAL_CHECK.md](docs/MANUAL_CHECK.md): 사람이 직접 확인할 목록
- [CLAUDE.md](CLAUDE.md): Claude Code로 고칠 때 지킬 규칙
