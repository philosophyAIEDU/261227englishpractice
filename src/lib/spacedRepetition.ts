export const INTERVAL_DAYS = [1, 3, 7, 14] as const

function startOfDay(t: number): Date {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d
}

/** 날짜 단위로 계산한다. 밤늦게 저장한 카드도 다음 날 아침에 복습할 수 있어야 하기 때문이다. */
export function dueAfter(stage: number, now: number): number {
  const days = INTERVAL_DAYS[Math.min(Math.max(stage, 0), INTERVAL_DAYS.length - 1)]!
  const d = startOfDay(now)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

export interface Schedule {
  stage: number
  dueAt: number
}

export function newSchedule(now: number): Schedule {
  return { stage: 0, dueAt: dueAfter(0, now) }
}

/** 기억했으면 다음 간격으로, 아니면 처음 간격으로 돌아간다. */
export function review(card: Schedule, remembered: boolean, now: number): Schedule {
  const stage = remembered ? Math.min(card.stage + 1, INTERVAL_DAYS.length - 1) : 0
  return { stage, dueAt: dueAfter(stage, now) }
}

export function isDue(card: Schedule, now: number): boolean {
  return card.dueAt <= now
}
