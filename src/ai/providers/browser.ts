import type { WorkerRequest, WorkerResponse } from '../worker'
import { AiError, type AiProvider } from './types'

export type BrowserModel = 'stt' | 'tts'
type Pending = { resolve: (r: Extract<WorkerResponse, { type: 'done' }>) => void; reject: (e: Error) => void }
type Body = WorkerRequest extends infer R ? (R extends { id: number } ? Omit<R, 'id'> : never) : never

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, Pending>()
const progressListeners = new Set<(model: BrowserModel, ratio: number) => void>()

function getWorker(): Worker {
  if (worker) return worker
  worker = new Worker(new URL('../worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
    if (data.type === 'progress') {
      progressListeners.forEach((f) => f(data.model, data.ratio))
      return
    }
    const p = pending.get(data.id)
    pending.delete(data.id)
    if (data.type === 'done') p?.resolve(data)
    else p?.reject(new Error(data.message))
  }
  worker.onerror = () => {
    pending.forEach((p) => p.reject(new Error('worker-crashed')))
    pending.clear()
    worker?.terminate()
    worker = null
  }
  return worker
}

function request(body: Body, transfer: Transferable[] = []) {
  return new Promise<Extract<WorkerResponse, { type: 'done' }>>((resolve, reject) => {
    const id = nextId++
    pending.set(id, { resolve, reject })
    getWorker().postMessage({ ...body, id }, transfer)
  })
}

export async function loadBrowserModel(model: BrowserModel, onProgress: (ratio: number) => void) {
  const listener = (m: BrowserModel, r: number) => m === model && onProgress(r)
  progressListeners.add(listener)
  try {
    await request({ type: 'load', model })
  } catch (cause) {
    throw new AiError('download-failed', { cause })
  } finally {
    progressListeners.delete(listener)
  }
}

export const browserProvider: AiProvider = {
  id: 'browser',
  async transcribe(samples) {
    try {
      return (await request({ type: 'stt', samples })).text ?? ''
    } catch (cause) {
      throw new AiError('stt-failed', { cause })
    }
  },
  async synthesize(text, voice) {
    try {
      return new Blob([(await request({ type: 'tts', text, voice })).audio!], { type: 'audio/wav' })
    } catch (cause) {
      throw new AiError('tts-failed', { cause })
    }
  },
}
