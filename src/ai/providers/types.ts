import type { VoiceId } from '../../config/models'

export type ChatMode = 'roleplay' | 'feedback' | 'sentence-check'
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}
export interface ChatOptions {
  mode: ChatMode
  schema?: object
  onToken?: (textSoFar: string) => void
  signal?: AbortSignal
}

/**
 * AI가 어디서 돌든 화면 코드는 이 모양만 안다.
 * 나중에 유료 API를 쓰는 "심화 모드"를 붙일 때도 cloud.ts 하나만 더하면 된다.
 */
export interface AiProvider {
  id: 'browser' | 'local'
  /** 16kHz 모노 음성을 영어 글자로 바꾼다. */
  transcribe(samples: Float32Array): Promise<string>
  synthesize(text: string, voice: VoiceId): Promise<Blob>
  chat?(messages: ChatMessage[], options: ChatOptions): Promise<string>
}

export class AiError extends Error {
  constructor(
    readonly code: 'offline' | 'chat-failed' | 'model-missing' | 'too-large' | 'stt-failed' | 'tts-failed' | 'download-failed',
    options?: ErrorOptions,
  ) {
    super(code, options)
  }
}
