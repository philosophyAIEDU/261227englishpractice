/// <reference lib="webworker" />
import { env, pipeline, type AutomaticSpeechRecognitionPipeline, type ProgressInfo } from '@huggingface/transformers'
import { KokoroTTS } from 'kokoro-js'
import wasmUrl from '#ort/ort-wasm-simd-threaded.jsep.wasm?url'
import mjsUrl from '#ort/ort-wasm-simd-threaded.jsep.mjs?url'
import { BROWSER_STT, BROWSER_TTS, type VoiceId } from '../config/models'

export type WorkerRequest = { id: number } & (
  | { type: 'load'; model: 'stt' | 'tts' }
  | { type: 'stt'; samples: Float32Array }
  | { type: 'tts'; text: string; voice: VoiceId }
)
export type WorkerResponse =
  | { type: 'progress'; model: 'stt' | 'tts'; ratio: number }
  | { id: number; type: 'done'; text?: string; audio?: ArrayBuffer }
  | { id: number; type: 'error'; message: string }

env.allowLocalModels = false
// 실행 파일은 외부 CDN이 아니라 이 사이트에서 받는다. 외부 접속은 모델 내려받기 하나로 줄인다.
env.backends.onnx.wasm!.wasmPaths = { wasm: wasmUrl, mjs: mjsUrl }

const send = (m: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(m, transfer)

function progressReporter(model: 'stt' | 'tts', expectedMB: number) {
  const files = new Map<string, number>()
  return (p: ProgressInfo) => {
    if (p.status !== 'progress') return
    files.set(p.file, p.loaded)
    const loaded = [...files.values()].reduce((a, b) => a + b, 0)
    send({ type: 'progress', model, ratio: Math.min(0.99, loaded / (expectedMB * 1024 * 1024)) })
  }
}

let stt: Promise<AutomaticSpeechRecognitionPipeline> | null = null
let tts: Promise<KokoroTTS> | null = null

async function createStt(): Promise<AutomaticSpeechRecognitionPipeline> {
  const gpu = await navigator.gpu?.requestAdapter().catch(() => null)
  const load = (device: 'webgpu' | 'wasm') =>
    // 모든 작업 종류를 합친 반환 타입이 너무 커서 TypeScript가 계산하지 못한다.
    (pipeline as unknown as (task: string, id: string, options: object) => Promise<AutomaticSpeechRecognitionPipeline>)(
      'automatic-speech-recognition',
      BROWSER_STT.id,
      { device, dtype: BROWSER_STT[device].dtype, progress_callback: progressReporter('stt', BROWSER_STT[device].approxMB) },
    )
  if (gpu) {
    try {
      const model = await load('webgpu')
      await model(new Float32Array(16000))
      return model
    } catch (e) {
      console.warn('WebGPU를 쓸 수 없어 CPU로 바꿉니다.', e)
    }
  }
  return load('wasm')
}

function getStt() {
  stt ??= createStt().catch((e) => {
    stt = null
    throw e
  })
  return stt
}
function getTts() {
  tts ??= KokoroTTS.from_pretrained(BROWSER_TTS.id, {
    dtype: BROWSER_TTS.dtype,
    device: 'wasm',
    progress_callback: progressReporter('tts', BROWSER_TTS.approxMB),
  }).catch((e) => {
    tts = null
    throw e
  })
  return tts
}

self.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  try {
    if (data.type === 'load') {
      await (data.model === 'stt' ? getStt() : getTts())
      send({ id: data.id, type: 'done' })
    } else if (data.type === 'stt') {
      const model = await getStt()
      // Whisper는 한 번에 30초까지만 듣기 때문에 긴 녹음은 겹쳐서 나눠 듣는다.
      const long = data.samples.length > 30 * 16000
      const out = await model(data.samples, long ? { chunk_length_s: 30, stride_length_s: 5 } : {})
      send({ id: data.id, type: 'done', text: (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text).trim() })
    } else {
      const audio = await (await getTts()).generate(data.text, { voice: data.voice })
      const wav = audio.toWav() as ArrayBuffer
      send({ id: data.id, type: 'done', audio: wav }, [wav])
    }
  } catch (e) {
    send({ id: data.id, type: 'error', message: e instanceof Error ? e.message : String(e) })
  }
}
