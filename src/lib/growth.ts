import type { Mistake, PracticeSession, SessionKind } from '../db/types'

export const METRIC_KEYS = ['pausesPerMin', 'firstResponseSec', 'words', 'wpm', 'newExpressions'] as const
export type MetricKey = (typeof METRIC_KEYS)[number]

const FREE_SPEECH: SessionKind[] = ['make', 'talk', 'again', 'baseline', 'checkpoint']

export interface GrowthPoint {
  id: string
  at: number
  kind: SessionKind
  value: number
}

/** 따라 말하기는 남의 문장을 말한 것이라 빼고, 스스로 말한 연습만 지표로 쓴다. */
export function growthSeries(sessions: PracticeSession[], key: MetricKey): GrowthPoint[] {
  return sessions
    .filter((s) => FREE_SPEECH.includes(s.kind) && s.metrics)
    .sort((a, b) => a.createdAt - b.createdAt)
    .flatMap((s) => {
      const value = pick(s, key)
      return value === null ? [] : [{ id: s.id, at: s.createdAt, kind: s.kind, value }]
    })
}

function pick(s: PracticeSession, key: MetricKey): number | null {
  const m = s.metrics!
  if (key === 'newExpressions') return s.kind === 'baseline' || s.kind === 'checkpoint' ? null : (s.usedExpressions?.length ?? 0)
  if (key === 'pausesPerMin') return m.speakingSec >= 3 ? Math.round((m.pauseCount / m.speakingSec) * 600) / 10 : null
  return m[key]
}

export interface MistakeGroup {
  type: Mistake['type']
  count: number
  examples: Mistake[]
}

/** 같은 종류의 실수가 두 번 이상 나왔을 때만 "자주 나오는 실수"로 본다. */
export function frequentMistakes(list: Mistake[]): MistakeGroup[] {
  const groups = new Map<Mistake['type'], Mistake[]>()
  for (const m of [...list].sort((a, b) => b.createdAt - a.createdAt)) groups.set(m.type, [...(groups.get(m.type) ?? []), m])
  return [...groups]
    .map(([type, all]) => ({ type, count: all.length, examples: all.slice(0, 3) }))
    .filter((g) => g.count >= 2)
    .sort((a, b) => b.count - a.count)
}
