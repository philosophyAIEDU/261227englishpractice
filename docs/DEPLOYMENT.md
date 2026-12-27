# 배포

## 지금 배포된 곳

- 주소: https://ai-wings-english.vercel.app
- 서비스: Vercel (GitHub 저장소와 연결)

## 다시 배포하기

GitHub에 올리면(push) 자동으로 다시 배포됩니다. 실패하면 기존 사이트가 그대로 유지됩니다. Vercel 프로젝트의 **Deployments**에서 실패한 줄을 누르면 이유가 나옵니다. 콘텐츠 형식 오류라면 파일 이름과 위치가 한국어로 적혀 있습니다.

정식 주소에 반영되는 가지(branch)는 Vercel의 **Settings → Environments → Production**에서 정합니다. 다른 가지에 올린 것은 미리보기 주소로만 나갑니다.

## 주소를 바꿀 때

로컬 서버는 정해진 주소의 사이트만 받아 줍니다. 주소를 바꾸면 아래를 함께 고치세요.

1. `local-server/config.yaml`의 `site_url`과 `allowed_origins` (끝에 `/` 없이)
2. 이 문서의 주소
3. GitHub에 올려 다시 배포 → 내려받기 zip에도 새 주소가 들어갑니다.

이미 설치한 사람은 자기 PC의 `config.yaml`에 새 주소를 추가하고 `start.bat`을 다시 켜야 합니다.

## Netlify로 옮기기

`netlify.toml`이 있어 저장소를 연결하기만 하면 됩니다. 주소가 달라지므로 위의 "주소를 바꿀 때"를 따라 하세요.

## 꼭 있어야 하는 헤더

`Cross-Origin-Opener-Policy: same-origin`과 `Cross-Origin-Embedder-Policy: credentialless`가 없으면 브라우저가 받아쓰기를 한 개의 스레드로만 돌려 느려집니다. 두 설정 파일에 이미 들어 있습니다.

## 배포한 뒤 확인

- 주소를 바로 열어도 되는지: `/practice/shadow`
- zip이 받아지는지: `/downloads/ai-wings-local-server.zip`
- [MANUAL_CHECK.md](MANUAL_CHECK.md)의 목록
