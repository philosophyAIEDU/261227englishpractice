import type { Mistake, PracticeSession } from '../db/types'
import { frequentMistakes, growthSeries } from './growth'
import { isChromium, isMobile, judgeLightMode, judgeLocalMode, type PcFacts } from './pcCheck'

const pc: PcFacts = { webgpu: true, mic: 'granted', memoryGB: 16, mobile: false, chromium: true, gpu: 'nvidia8' }
describe('내 PC 확인', () => {
  it.each<[Partial<PcFacts>, string, string]>([
    [{}, 'green', 'green'],
    [{ gpu: 'nvidia6' }, 'green', 'yellow'],
    [{ gpu: 'none' }, 'green', 'red'],
    [{ gpu: 'unknown' }, 'green', 'yellow'],
    [{ chromium: false }, 'green', 'yellow'],
    [{ mobile: true }, 'green', 'red'],
    [{ memoryGB: 4 }, 'green', 'yellow'],
    [{ memoryGB: null }, 'green', 'green'],
    [{ webgpu: false }, 'yellow', 'green'],
    [{ mic: 'denied' }, 'yellow', 'green'],
    [{ mic: 'unsupported' }, 'red', 'green'],
  ])('%o', (patch, light, local) => {
    expect(judgeLightMode({ ...pc, ...patch }).light).toBe(light)
    expect(judgeLocalMode({ ...pc, ...patch }).light).toBe(local)
  })
  it('브라우저를 구분한다', () => {
    const chrome = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/142.0 Safari/537.36'
    const safari = 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'
    expect([isChromium(chrome), isChromium(safari), isChromium('Mozilla/5.0 (iPhone) CriOS/142')]).toEqual([true, false, false])
    expect([isMobile(chrome), isMobile('Mozilla/5.0 (iPhone)')]).toEqual([false, true])
  })
})

const metrics = { pauseCount: 3, words: 20, wpm: 90, speakingSec: 30, firstResponseSec: null }
const session = (patch: Partial<PracticeSession>): PracticeSession => ({ id: 'x', kind: 'make', createdAt: 1, title: '', transcript: '', metrics, ...patch })
describe('성장 지표', () => {
  it('스스로 말한 연습만 오래된 순으로 보여 준다', () => {
    const list = [session({ id: 'b', createdAt: 2 }), session({ id: 'a' }), session({ id: 'c', kind: 'shadow' }), session({ id: 'd', metrics: undefined })]
    expect(growthSeries(list, 'words').map((p) => p.id)).toEqual(['a', 'b'])
    expect(growthSeries(list, 'pausesPerMin')[0]?.value).toBe(6)
    expect(growthSeries(list, 'firstResponseSec')).toEqual([])
  })
  it('두 번 이상 나온 실수만 모은다', () => {
    const m = (id: string, type: Mistake['type'], createdAt: number): Mistake => ({ id, type, createdAt, sessionId: 's', original: '', better: '', reasonKo: '' })
    const r = frequentMistakes([m('1', 'grammar', 1), m('2', 'grammar', 2), m('3', 'clarity', 3)])
    expect(r.map((g) => [g.type, g.count, g.examples[0]?.id])).toEqual([['grammar', 2, '2']])
  })
})
