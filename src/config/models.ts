/** 모델 이름·용량·라이선스는 이 파일에서만 관리한다. 확인 근거는 docs/MODEL_NOTES.md에 있다. */
export const CHECKED_AT = '2026-12-27'

export interface ModelInfo {
  id: string
  name: string
  role: string
  runsOn: string
  license: string
  url: string
  sizeNote?: string
  caution?: string
}

export const LOCAL_MODELS = {
  stt: {
    id: 'small.en',
    name: 'Faster Whisper small.en',
    role: '음성 → 글자',
    runsOn: '내 PC · CPU (int8)',
    license: 'MIT',
    url: 'https://huggingface.co/Systran/faster-whisper-small.en',
  },
  chat: {
    id: 'qwen3.5:4b',
    name: 'Qwen3.5 4B',
    role: '대화 · 교정 · 표현 지도',
    runsOn: '내 PC · Ollama (GPU)',
    license: 'Apache 2.0',
    url: 'https://ollama.com/library/qwen3.5:4b',
    sizeNote: '약 3.4GB',
  },
  tts: {
    id: 'hexgrad/Kokoro-82M',
    name: 'Kokoro 82M',
    role: '글자 → 음성',
    runsOn: '내 PC · CPU',
    license: 'Apache 2.0',
    url: 'https://huggingface.co/hexgrad/Kokoro-82M',
  },
} satisfies Record<string, ModelInfo>

/** Windows에서 모델 파일이 저장되는 기본 폴더 */
export const MODEL_FOLDERS = { huggingface: '%USERPROFILE%\\.cache\\huggingface', ollama: '%USERPROFILE%\\.ollama' } as const

export const BROWSER_STT = {
  id: 'onnx-community/whisper-base.en',
  name: 'Whisper base.en (브라우저용)',
  license: 'MIT',
  url: 'https://huggingface.co/onnx-community/whisper-base.en',
  webgpu: { dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }, approxMB: 206 },
  wasm: { dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, approxMB: 77 },
} as const

export const BROWSER_TTS = {
  id: 'onnx-community/Kokoro-82M-v1.0-ONNX',
  name: 'Kokoro 82M (브라우저용)',
  license: 'Apache 2.0',
  url: 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX',
  dtype: 'q8',
  approxMB: 92,
} as const

export const LFM_AUDIO: ModelInfo & { ggufUrl: string; licenseUrl: string } = {
  id: 'LiquidAI/LFM3-Audio-2B',
  name: 'LFM3-Audio-2B',
  role: '실험용 음성 대화',
  runsOn: '내 PC · llama.cpp',
  license: 'LFM Open License v1.0',
  url: 'https://huggingface.co/LiquidAI/LFM3-Audio-2B',
  ggufUrl: 'https://huggingface.co/LiquidAI/LFM3-Audio-2B-GGUF',
  licenseUrl: 'https://huggingface.co/LiquidAI/LFM3-Audio-2B/blob/main/LICENSE',
  sizeNote: 'Q4 약 1.1GB',
  caution: '연 매출 1,000만 달러 이상인 법인의 상업적 이용은 허용되지 않아요.',
}

export const MOSHI = { name: 'Moshi', faqUrl: 'https://github.com/kyutai-labs/moshi/blob/main/FAQ.md' }

export const VOICES = [
  { id: 'af_heart', label: '여성 · 미국 영어' },
  { id: 'am_michael', label: '남성 · 미국 영어' },
  { id: 'bf_emma', label: '여성 · 영국 영어' },
  { id: 'bm_george', label: '남성 · 영국 영어' },
] as const
export type VoiceId = (typeof VOICES)[number]['id']

export const LIBRARIES = [
  { name: 'React · React Router · Dexie 등 웹 라이브러리', license: 'MIT / Apache 2.0', url: 'https://react.dev' },
  { name: 'Lucide 아이콘', license: 'ISC', url: 'https://lucide.dev/license' },
  { name: 'Transformers.js', license: 'Apache 2.0', url: 'https://github.com/huggingface/transformers.js' },
  { name: 'kokoro-js', license: 'Apache 2.0', url: 'https://github.com/hexgrad/kokoro' },
  { name: 'ONNX Runtime Web', license: 'MIT', url: 'https://github.com/microsoft/onnxruntime' },
  { name: 'faster-whisper', license: 'MIT', url: 'https://github.com/SYSTRAN/faster-whisper' },
  { name: 'Ollama', license: 'MIT', url: 'https://github.com/ollama/ollama' },
  { name: 'FastAPI · Uvicorn · HTTPX', license: 'MIT / BSD', url: 'https://fastapi.tiangolo.com' },
  { name: 'Pretendard 글꼴', license: 'SIL OFL 1.1', url: 'https://github.com/orioncactus/pretendard' },
  { name: 'Literata 글꼴', license: 'SIL OFL 1.1', url: 'https://github.com/googlefonts/literata' },
]
