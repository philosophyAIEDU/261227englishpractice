export type Light = 'green' | 'yellow' | 'red'
export type GpuChoice = 'nvidia8' | 'nvidia6' | 'other' | 'none' | 'unknown'
export type MicState = 'granted' | 'prompt' | 'denied' | 'unsupported'

export interface PcFacts {
  webgpu: boolean
  mic: MicState
  /** 브라우저가 알려 주는 대략적인 메모리(GB). 상한이 있어 실제보다 작게 나올 수 있다. */
  memoryGB: number | null
  mobile: boolean
  chromium: boolean
  gpu: GpuChoice
}

export type LightReason = 'mobile' | 'browser' | 'noGpu' | 'smallGpu' | 'unknownGpu' | 'lowMemory' | 'noMic' | 'micDenied' | 'noWebgpu' | 'ok'

export interface Verdict {
  light: Light
  reason: LightReason
}

export function judgeLightMode(f: PcFacts): Verdict {
  if (f.mic === 'unsupported') return { light: 'red', reason: 'noMic' }
  if (f.mic === 'denied') return { light: 'yellow', reason: 'micDenied' }
  if (!f.webgpu) return { light: 'yellow', reason: 'noWebgpu' }
  return { light: 'green', reason: 'ok' }
}

export function judgeLocalMode(f: PcFacts): Verdict {
  if (f.mobile) return { light: 'red', reason: 'mobile' }
  if (f.gpu === 'none') return { light: 'red', reason: 'noGpu' }
  if (!f.chromium) return { light: 'yellow', reason: 'browser' }
  if (f.gpu === 'nvidia6' || f.gpu === 'other') return { light: 'yellow', reason: 'smallGpu' }
  if (f.gpu === 'unknown') return { light: 'yellow', reason: 'unknownGpu' }
  if (f.memoryGB !== null && f.memoryGB < 8) return { light: 'yellow', reason: 'lowMemory' }
  return { light: 'green', reason: 'ok' }
}

export function isChromium(ua: string): boolean {
  return /Chrome\/|Edg\//.test(ua) && !/CriOS|EdgiOS|FxiOS/.test(ua)
}
export function isMobile(ua: string): boolean {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua)
}
