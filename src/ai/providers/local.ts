import { STT_RATE, encodeWav } from '../../audio/wav'
import { LOCAL_SERVER_URL, MAX_TEXT_CHARS } from '../../config/site'
import { AiError, type AiProvider, type ChatMessage, type ChatOptions } from './types'

/** 로컬 서버가 사이트까지 함께 보여 주는 경우(/app)에는 같은 주소를 쓴다. */
export const localBase = import.meta.env.BASE_URL === '/app/' ? window.location.origin : LOCAL_SERVER_URL

export type ModelState = 'loading' | 'ready' | 'error' | 'missing'
export interface Health {
  version: string
  models: Record<'stt' | 'chat' | 'tts', { state: ModelState; name: string; detail?: string }>
}

export async function fetchHealth(signal?: AbortSignal): Promise<Health> {
  const res = await call('/health', { signal })
  const data = (await res.json()) as Health
  if (!data?.models?.stt) throw new AiError('offline')
  return data
}

async function call(path: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(localBase + path, init)
  } catch (cause) {
    if (init?.signal?.aborted) throw cause
    throw new AiError('offline', { cause })
  }
  if (res.ok) return res
  const code = ((await res.json().catch(() => null)) as { code?: string } | null)?.code
  if (code === 'model-missing') throw new AiError('model-missing')
  if (res.status === 413) throw new AiError('too-large')
  throw new AiError(path === '/stt' ? 'stt-failed' : path === '/tts' ? 'tts-failed' : 'chat-failed')
}

const post = (path: string, body: unknown, signal?: AbortSignal) =>
  call(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal })

export const localProvider: Required<AiProvider> = {
  id: 'local',
  async transcribe(samples) {
    const form = new FormData()
    form.append('audio', encodeWav(samples, STT_RATE), 'speech.wav')
    const res = await call('/stt', { method: 'POST', body: form })
    return ((await res.json()) as { text: string }).text.trim()
  },
  async synthesize(text, voice) {
    return (await post('/tts', { text: text.slice(0, MAX_TEXT_CHARS), voice, speed: 1 })).blob()
  },
  async chat(messages: ChatMessage[], { mode, schema, onToken, signal }: ChatOptions) {
    const body = { mode, messages: messages.map((m) => ({ ...m, content: m.content.slice(0, MAX_TEXT_CHARS) })), format: schema }
    const res = await post('/chat', body, signal)
    if (mode !== 'roleplay') return ((await res.json()) as { content: string }).content
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
    let text = ''
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        text += value
        onToken?.(text)
      }
    } catch (cause) {
      throw new AiError('chat-failed', { cause })
    }
    if (!text.trim()) throw new AiError('chat-failed')
    return text.trim()
  },
}
