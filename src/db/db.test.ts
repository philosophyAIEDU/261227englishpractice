import { addCards, db, saveSession, wipeAll } from '.'
import { exportBackup, importBackup } from './backup'
import { migrate } from './migrations'

const feedback = {
  goodPoints: ['좋아요'],
  items: [{ original: 'I very like it', better: 'I really like it.', reasonKo: 'really를 써요.', type: 'grammar' as const }],
  practiceExpressions: ["I'm interested in...", 'I really like it'],
  meaningConveyed: 'mostly' as const,
}
beforeEach(wipeAll)

describe('저장', () => {
  it('피드백을 저장하면 카드와 실수 목록이 겹치지 않게 쌓인다', async () => {
    const id = await saveSession({ kind: 'talk', title: 't', transcript: 'I very like it', feedback })
    expect((await db.cards.toArray()).map((c) => c.en).sort()).toEqual(['I really like it.', "I'm interested in..."])
    expect(await db.mistakes.count()).toBe(1)
    expect((await db.sessions.get(id))?.meaningAi).toBe('mostly')
  })
  it('전에 배운 표현을 쓴 것만 센다', async () => {
    await addCards([{ en: "I'm interested in..." }])
    const id = await saveSession({ kind: 'make', title: 't', transcript: 'I am interested in maps. I very like it. I really like it', feedback })
    expect((await db.sessions.get(id))?.usedExpressions).toEqual(["I'm interested in..."])
  })
  it('대소문자나 부호만 다른 카드는 다시 만들지 않는다', async () => {
    expect(await addCards([{ en: 'Let me think.' }, { en: 'let me think' }, { en: '...' }])).toBe(1)
  })
})

const read = async (b: Blob) => JSON.parse(await b.text()) as Record<string, unknown[]>

describe('백업', () => {
  it('내보낸 파일로 기록을 되살린다', async () => {
    await saveSession({ kind: 'talk', title: 't', transcript: 'hello', feedback })
    const text = await (await exportBackup(false)).text()
    await wipeAll()
    expect(await importBackup(text)).toEqual({ ok: true, sessions: 1, cards: 2 })
    expect((await db.sessions.toArray())[0]?.feedback).toEqual(feedback)
    await importBackup(text)
    expect(await db.sessions.count()).toBe(1)
    expect(await db.cards.count()).toBe(2)
  })
  it('녹음은 고른 경우에만 넣는다', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 255])], { type: 'audio/webm' })
    const sessionId = await saveSession({ kind: 'shadow', title: 't', transcript: '' }, [blob])
    expect((await read(await exportBackup(false))).recordings).toEqual([])
    expect((await read(await exportBackup(true))).recordings).toMatchObject([{ sessionId, mime: 'audio/webm', base64: 'AQL/' }])
  })
  it('다른 파일이나 깨진 파일은 아무것도 바꾸지 않는다', async () => {
    await addCards([{ en: 'keep me' }])
    for (const bad of ['', '{}', '[]', '{"schemaVersion":1}', '{"schemaVersion":"1"}']) expect(await importBackup(bad)).toEqual({ ok: false, error: 'not-a-backup' })
    expect(await importBackup('{"schemaVersion":99}')).toEqual({ ok: false, error: 'newer-version' })
    expect(await db.cards.count()).toBe(1)
  })
})

describe('마이그레이션', () => {
  const steps = { 1: (d: object) => ({ ...d, a: 1 }), 2: (d: object) => ({ ...d, b: 2 }) }
  it('버전을 하나씩 올린다', () => {
    expect(migrate({ schemaVersion: 1 }, 3, steps)).toEqual({ schemaVersion: 3, a: 1, b: 2 })
    expect(migrate({ schemaVersion: 2 }, 3, steps)).toEqual({ schemaVersion: 3, b: 2 })
  })
  it('빠진 단계가 있으면 멈춘다', () => {
    expect(() => migrate({ schemaVersion: 1 }, 2, {})).toThrow('no-migration')
  })
})
