import { analyzeSpeech } from './analysis'
import { computeMetrics, firstResponseSec, mergeMetrics } from '../lib/metrics'

const RATE = 16000
/** [초, 음량] 구간을 이어 붙인 합성 음성. 실제 마이크처럼 약한 잡음을 섞는다. */
function synth(...parts: [number, number][]): Float32Array {
  const out: number[] = []
  let seed = 1
  for (const [sec, amp] of parts)
    for (let i = 0; i < sec * RATE; i++) {
      seed = (seed * 16807) % 2147483647
      out.push(amp * Math.sin((2 * Math.PI * 220 * i) / RATE) + 0.002 * (seed / 2147483647 - 0.5))
    }
  return Float32Array.from(out)
}

describe('analyzeSpeech', () => {
  it('0.8초 이상의 침묵만 센다', () => {
    const r = analyzeSpeech(synth([1, 0.3], [1, 0], [1, 0.3], [0.5, 0], [1, 0.3], [0.9, 0], [1, 0.3]), RATE)
    expect(r.pauseCount).toBe(2)
  })
  it('앞뒤의 빈 시간은 멈춤이 아니고, 시작과 끝을 찾는다', () => {
    const r = analyzeSpeech(synth([1.5, 0], [2, 0.3], [2, 0]), RATE)
    expect(r.pauseCount).toBe(0)
    expect(r.onsetSec).toBeCloseTo(1.5, 1)
    expect(r.endSec).toBeCloseTo(3.5, 1)
  })
  it('작은 목소리도 알아듣는다', () => {
    expect(analyzeSpeech(synth([0.5, 0], [1, 0.03], [1, 0], [1, 0.03]), RATE).pauseCount).toBe(1)
  })
  it('딸깍 소리는 말로 보지 않는다', () => {
    expect(analyzeSpeech(synth([1, 0], [0.02, 0.5], [2, 0], [1, 0.3]), RATE).onsetSec).toBeCloseTo(3.02, 1)
  })
  it('조용한 녹음은 말이 없다고 알린다', () => {
    expect(analyzeSpeech(synth([2, 0]), RATE).onsetSec).toBeNull()
    expect(analyzeSpeech(new Float32Array(0), RATE).onsetSec).toBeNull()
  })
})

describe('지표', () => {
  it('첫 응답 시간 = 버튼을 누르기까지 + 녹음 속 첫 말소리까지', () => {
    expect(firstResponseSec(1000, 2200, 0.6)).toBeCloseTo(1.8)
    expect(firstResponseSec(5000, 4000, 0.5)).toBe(0)
    expect(firstResponseSec(null, 1, 1)).toBeNull()
    expect(firstResponseSec(1, 1, null)).toBeNull()
  })
  it('분당 단어 수는 실제로 말한 시간으로 계산한다', () => {
    const m = computeMetrics('one two three four', { durationSec: 9, onsetSec: 2, endSec: 4, pauseCount: 1 })
    expect(m).toMatchObject({ words: 4, wpm: 120, pauseCount: 1, speakingSec: 2 })
    expect(computeMetrics('typed text', null).wpm).toBeNull()
  })
  it('여러 번 말한 기록을 합친다', () => {
    const one = { pauseCount: 1, words: 10, wpm: 60, speakingSec: 10, firstResponseSec: 1 }
    expect(mergeMetrics([one, { ...one, firstResponseSec: 3 }, { ...one, speakingSec: 0, firstResponseSec: null }])).toEqual({
      pauseCount: 3, words: 30, wpm: 60, speakingSec: 20, firstResponseSec: 2,
    })
  })
})
