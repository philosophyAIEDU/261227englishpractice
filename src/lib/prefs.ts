import { useSyncExternalStore } from 'react'
import type { VoiceId } from '../config/models'
import type { Level } from '../prompts/roleplay'

export interface Prefs {
  level: Level
  maxHint: 0 | 1 | 2 | 3
  autoStop: boolean
  voice: VoiceId
  /** 사용자가 직접 연결을 누른 뒤에만 켜진다. 첫 방문에 브라우저 권한 창이 뜨면 놀라기 때문이다. */
  localEnabled: boolean
  consentStt: boolean
  consentTts: boolean
  dismissedHelp: string[]
}

const KEY = 'ai-wings:prefs'
const DEFAULTS: Prefs = {
  level: 'beginner',
  maxHint: 3,
  autoStop: false,
  voice: 'af_heart',
  localEnabled: false,
  consentStt: false,
  consentTts: false,
  dismissedHelp: [],
}

function read(): Prefs {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>) }
  } catch {
    return DEFAULTS
  }
}

let current = read()
const listeners = new Set<() => void>()

export const getPrefs = () => current
export function setPrefs(patch: Partial<Prefs>) {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // 저장이 막혀 있어도 이번 방문 동안은 메모리의 값으로 동작한다.
  }
  listeners.forEach((f) => f())
}
export function resetPrefs() {
  setPrefs(DEFAULTS)
}
export function usePrefs(): Prefs {
  return useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), getPrefs)
}
