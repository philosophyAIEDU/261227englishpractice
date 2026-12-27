import Dexie, { type EntityTable } from 'dexie'
import { containsExpression, normalize } from '../lib/textDiff'
import { newSchedule } from '../lib/spacedRepetition'
import type { ChecklistItem, Mistake, PracticeSession, Recording, ReviewCard } from './types'

class WingsDb extends Dexie {
  sessions!: EntityTable<PracticeSession, 'id'>
  recordings!: EntityTable<Recording, 'id'>
  cards!: EntityTable<ReviewCard, 'id'>
  mistakes!: EntityTable<Mistake, 'id'>
  checklist!: EntityTable<ChecklistItem, 'id'>
  constructor() {
    super('ai-wings')
    // 표 구조를 바꿀 때는 이 줄을 고치지 말고 version(2).stores(...).upgrade(...)를 덧붙인다.
    this.version(1).stores({
      sessions: 'id, kind, createdAt',
      recordings: 'id, sessionId',
      cards: 'id, &key, dueAt',
      mistakes: 'id, type, createdAt',
      checklist: 'id',
    })
  }
}

export const db = new WingsDb()

export function newId(): string {
  // randomUUID는 HTTPS나 localhost에서만 쓸 수 있어 대비책을 둔다.
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export async function addCards(list: { en: string; noteKo?: string }[], now = Date.now()): Promise<number> {
  let added = 0
  await db.transaction('rw', db.cards, async () => {
    for (const { en, noteKo } of list) {
      const key = normalize(en)
      if (!key || (await db.cards.where('key').equals(key).count())) continue
      await db.cards.add({ id: newId(), key, en: en.trim(), noteKo, createdAt: now, ...newSchedule(now) })
      added++
    }
  })
  return added
}

export async function findUsedExpressions(transcript: string): Promise<string[]> {
  const cards = await db.cards.toArray()
  return cards.filter((c) => containsExpression(transcript, c.en)).map((c) => c.en)
}

/** 연습 한 번을 저장한다. 피드백이 있으면 복습 카드와 실수 목록도 함께 쌓는다. */
export async function saveSession(
  data: Omit<PracticeSession, 'id' | 'createdAt' | 'usedExpressions'>,
  audio: Blob[] = [],
  now = Date.now(),
): Promise<string> {
  const id = newId()
  // 방금 받은 피드백 표현이 "썼다"고 잡히지 않도록 카드를 만들기 전에 찾는다.
  const usedExpressions = data.kind === 'talk' || data.kind === 'make' || data.kind === 'again' ? await findUsedExpressions(data.transcript) : []
  await db.transaction('rw', db.sessions, db.recordings, async () => {
    await db.sessions.add({ ...data, id, createdAt: now, usedExpressions })
    await db.recordings.bulkAdd(audio.map((blob) => ({ id: newId(), sessionId: id, createdAt: now, blob })))
  })
  if (data.feedback) await saveFeedback(id, data.feedback, now)
  return id
}

export async function saveFeedback(sessionId: string, feedback: NonNullable<PracticeSession['feedback']>, now = Date.now()) {
  await db.sessions.update(sessionId, { feedback, meaningAi: feedback.meaningConveyed })
  await db.mistakes.bulkAdd(feedback.items.map((item) => ({ id: newId(), sessionId, createdAt: now, ...item })))
  await addCards(
    [...feedback.items.map((i) => ({ en: i.better, noteKo: i.reasonKo })), ...feedback.practiceExpressions.map((en) => ({ en }))],
    now,
  )
}

export async function wipeAll() {
  await db.transaction('rw', db.tables, () => Promise.all(db.tables.map((t) => t.clear())))
}
