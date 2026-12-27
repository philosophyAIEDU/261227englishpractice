import { useSyncExternalStore } from 'react'
import { BROWSER_STT, BROWSER_TTS } from '../config/models'
import { setPrefs } from '../lib/prefs'
import { loadBrowserModel, type BrowserModel } from './providers/browser'

export interface ModelStatus {
  state: 'none' | 'loading' | 'ready' | 'error'
  ratio: number
}
const store: Record<BrowserModel, ModelStatus> = { stt: { state: 'none', ratio: 0 }, tts: { state: 'none', ratio: 0 } }
const listeners = new Set<() => void>()

function set(model: BrowserModel, next: ModelStatus) {
  store[model] = next
  listeners.forEach((f) => f())
}

export function useBrowserModel(model: BrowserModel): ModelStatus {
  return useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), () => store[model])
}

/** 용량을 확인하고 동의한 뒤에만 부른다. */
export async function startBrowserModel(model: BrowserModel) {
  if (store[model].state === 'loading' || store[model].state === 'ready') return
  set(model, { state: 'loading', ratio: 0 })
  try {
    await loadBrowserModel(model, (ratio) => set(model, { state: 'loading', ratio }))
    set(model, { state: 'ready', ratio: 1 })
    setPrefs(model === 'stt' ? { consentStt: true } : { consentTts: true })
  } catch (e) {
    console.warn('model load failed', e)
    set(model, { state: 'error', ratio: 0 })
  }
}

let sttSize: Promise<number> | null = null
/** 그래픽 가속이 되는 PC는 더 큰 파일을 쓰므로, 동의를 받기 전에 실제로 받을 용량을 알아낸다. */
export function sttDownloadMB(): Promise<number> {
  sttSize ??= (async () => {
    const adapter = await navigator.gpu?.requestAdapter().catch(() => null)
    return adapter ? BROWSER_STT.webgpu.approxMB : BROWSER_STT.wasm.approxMB
  })()
  return sttSize
}
export const TTS_DOWNLOAD_MB = BROWSER_TTS.approxMB
