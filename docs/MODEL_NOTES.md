# 모델 메모

확인한 날: **2026-12-27**. 이름, 크기, 라이선스는 바뀔 수 있으니 영상을 찍기 전에 출처를 다시 확인하세요. 코드에서는 `src/config/models.ts`와 `local-server/config.yaml`에서 고칩니다.

## 쓰고 있는 모델

| 역할 | 모델 | 어디서 | 크기 | 라이선스 |
|---|---|---|---|---|
| 받아쓰기 | Whisper base.en (ONNX) | 브라우저 | 약 77MB (WebGPU는 약 206MB) | MIT |
| 목소리 | Kokoro-82M (ONNX) | 브라우저 | 약 92MB (WebGPU는 약 326MB) | Apache-2.0 |
| 받아쓰기 | faster-whisper small.en | 로컬 서버 | 처음 켤 때 자동으로 받음 | MIT |
| 대화·피드백 | qwen3.5:4b (Ollama) | 로컬 서버 | 3.4GB | Apache-2.0 |
| 목소리 | Kokoro-82M | 로컬 서버 | 처음 켤 때 자동으로 받음 | Apache-2.0 |

출처: [Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) · [Ollama qwen3.5:4b](https://ollama.com/library/qwen3.5:4b) · [faster-whisper](https://github.com/SYSTRAN/faster-whisper) · [Systran small.en](https://huggingface.co/Systran/faster-whisper-small.en) · [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)

ollama.com은 개발 환경에서 직접 열 수 없어 **검색 결과에 나온 내용으로** 확인했습니다. 모델 크기를 공식 페이지에서 한 번 더 확인하세요.

## 직접 돌려 본 것

GPU가 없는 4코어 리눅스 컨테이너에서 확인했습니다. 사용자 PC의 속도가 아닙니다.

| 확인한 것 | 결과 |
|---|---|
| 브라우저 Whisper (WASM) | Chromium에서 가짜 마이크로 녹음한 문장을 글자로 바꿈 |
| 브라우저 Kokoro (WASM) | Chromium에서 음성을 만듦 |
| 서버 Kokoro | 4.2초 문장에 약 1.75초 |
| 서버 Whisper | 같은 문장에 약 2.0~2.2초, 글자 일치 |
| Qwen 대화와 피드백 | **미확인.** 이 환경에 Ollama가 없어 가짜 응답으로 흐름만 확인 |
| RTX 4060 8GB의 속도와 메모리 | **미확인** |

## 설계에 영향을 준 사실

**Qwen3.5는 생각하기(thinking)가 기본으로 켜져 있습니다.** 대화가 느려지므로 서버가 Ollama의 `/api/chat`에 `think: false`를 보냅니다. OpenAI 호환 주소(`/v1`)에서는 이 값이 무시된다고 해서 쓰지 않습니다. `think: false`와 `format`을 함께 쓰면 JSON이 깨진다는 [보고](https://github.com/ollama/ollama/issues/14645)가 있어, 피드백의 두 번째 시도에서는 `format`을 뺍니다. ([공식 문서](https://docs.ollama.com/capabilities/thinking))

**Chrome은 로컬 네트워크 접근을 사용자에게 묻습니다.** 처음 계획의 `Access-Control-Allow-Private-Network` 방식은 Chrome 142부터 [권한 창 방식](https://developer.chrome.com/blog/local-network-access)으로 바뀌었습니다. 그래서 화면에서 "허용"을 누르라고 안내하고, 헤더는 예전 브라우저를 위해 남겨 두었습니다. Edge와 Safari의 동작은 미확인입니다.

**torch는 2.8.0으로 고정했습니다.** 최신판(2.16)에서는 Kokoro가 실행되지 않았습니다.

## 실험실 모델: 설치 안내만 있는 이유

| 모델 | 상태 | 이유 |
|---|---|---|
| LFM3-Audio-2B | 안내만 | 영어 음성 대화를 지원하고 [llama.cpp로 서버를 켜는 방법](https://huggingface.co/LiquidAI/LFM3-Audio-2B-GGUF)이 있습니다. 그러나 소리를 주고받는 형식을 직접 돌려 확인하지 못해 연결 코드는 만들지 않았습니다. |
| Moshi | 안내만 | [공식 FAQ](https://github.com/kyutai-labs/moshi/blob/main/FAQ.md)가 8GB GPU에서는 지금 불가능하다고 답합니다. |

LFM3의 라이선스는 LFM Open License v1.0입니다. 연 매출 1,000만 달러 이상인 법인의 상업적 사용은 허용하지 않고, 자격을 갖춘 비영리 단체에는 예외가 있습니다. 사용 전에 원문을 읽으세요.

## 알려진 npm 경고

`npm audit`이 `sharp`, `tar`, `glob` 계열을 알립니다. `sharp`와 `tar`는 transformers.js가 Node에서만 쓰는 부품이고 `glob`은 빌드 도구라서, 방문자에게 보내는 파일에는 들어가지 않습니다. 상위 패키지가 고치면 함께 올리세요.
