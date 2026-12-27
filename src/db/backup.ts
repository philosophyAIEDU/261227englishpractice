import { z } from 'zod'
import { db } from './index'
import { migrate, SCHEMA_VERSION } from './migrations'
import type { ChecklistItem, Mistake, PracticeSession, Recording, ReviewCard } from './types'

const id = z.string().min(1)
const time = z.number()
const meaning = z.enum(['yes', 'mostly', 'not-yet'])
const mistakeType = z.enum(['grammar', 'word-choice', 'naturalness', 'clarity'])
const item = z.object({ original: z.string(), better: z.string(), reasonKo: z.string(), type: mistakeType })
const backupSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  sessions: z.array(
    z.object({
      id,
      createdAt: time,
      kind: z.enum(['listen', 'shadow', 'make', 'talk', 'again', 'baseline', 'checkpoint']),
      title: z.string(),
      transcript: z.string(),
      reference: z.string().optional(),
      metrics: z
        .object({
          pauseCount: z.number(),
          words: z.number(),
          wpm: z.number().nullable(),
          speakingSec: z.number(),
          firstResponseSec: z.number().nullable(),
        })
        .optional(),
      turns: z.array(z.object({ role: z.enum(['assistant', 'user']), text: z.string() })).optional(),
      feedback: z
        .object({ goodPoints: z.array(z.string()), items: z.array(item), practiceExpressions: z.array(z.string()), meaningConveyed: meaning })
        .optional(),
      meaningAi: meaning.optional(),
      meaningSelf: meaning.optional(),
      usedExpressions: z.array(z.string()).optional(),
      firstSessionId: z.string().optional(),
    }),
  ),
  cards: z.array(
    z.object({
      id,
      key: z.string().min(1),
      en: z.string(),
      noteKo: z.string().optional(),
      createdAt: time,
      stage: z.number().int().min(0).max(3),
      dueAt: time,
      reviewedAt: time.optional(),
    }),
  ),
  mistakes: z.array(item.extend({ id, sessionId: id, createdAt: time })),
  checklist: z.array(z.object({ id, doneAt: time })),
  recordings: z.array(z.object({ id, sessionId: id, createdAt: time, mime: z.string().regex(/^audio\//), base64: z.string() })).default([]),
})

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

export async function exportBackup(includeAudio: boolean): Promise<Blob> {
  const recordings = includeAudio
    ? await Promise.all((await db.recordings.toArray()).map(async ({ blob, ...r }) => ({ ...r, mime: blob.type || 'audio/webm', base64: await toBase64(blob) })))
    : []
  const data = {
    app: 'ai-wings-english',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    sessions: await db.sessions.toArray(),
    cards: await db.cards.toArray(),
    mistakes: await db.mistakes.toArray(),
    checklist: await db.checklist.toArray(),
    recordings,
  }
  return new Blob([JSON.stringify(data)], { type: 'application/json' })
}

export type ImportError = 'not-a-backup' | 'newer-version'

/** 지금 기록을 지우지 않고 합친다. 같은 id는 파일의 내용으로 바뀐다. */
export async function importBackup(text: string): Promise<{ ok: true; sessions: number; cards: number } | { ok: false; error: ImportError }> {
  let data: z.infer<typeof backupSchema>
  try {
    data = backupSchema.parse(migrate(JSON.parse(text)))
  } catch (e) {
    return { ok: false, error: e instanceof Error && e.message === 'newer-version' ? 'newer-version' : 'not-a-backup' }
  }
  const recordings: Recording[] = data.recordings.map(({ mime, base64, ...r }) => ({
    ...r,
    blob: new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: mime }),
  }))
  let cards = 0
  await db.transaction('rw', db.tables, async () => {
    await db.sessions.bulkPut(data.sessions as PracticeSession[])
    await db.mistakes.bulkPut(data.mistakes as Mistake[])
    await db.checklist.bulkPut(data.checklist as ChecklistItem[])
    await db.recordings.bulkPut(recordings)
    for (const card of data.cards as ReviewCard[]) {
      const same = await db.cards.where('key').equals(card.key).first()
      if (same && same.id !== card.id) continue
      await db.cards.put(card)
      cards++
    }
  })
  return { ok: true, sessions: data.sessions.length, cards }
}
