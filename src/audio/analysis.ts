import { PAUSE_MIN_SEC } from '../config/site'

const FRAME_SEC = 0.02

export interface SpeechAnalysis {
  durationSec: number
  /** 녹음 시작부터 말을 시작하기까지. 말소리가 없으면 null */
  onsetSec: number | null
  endSec: number | null
  pauseCount: number
}

function frameLevels(samples: Float32Array, sampleRate: number): number[] {
  const size = Math.max(1, Math.round(sampleRate * FRAME_SEC))
  const levels: number[] = []
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0
    for (let j = i; j < i + size; j++) sum += samples[j]! * samples[j]!
    levels.push(Math.sqrt(sum / size))
  }
  return levels
}

/** 말하는 동안 생긴 0.8초 이상의 침묵만 센다. 녹음 앞뒤의 빈 시간은 멈춤이 아니다. */
export function analyzeSpeech(samples: Float32Array, sampleRate: number, minPauseSec = PAUSE_MIN_SEC): SpeechAnalysis {
  const levels = frameLevels(samples, sampleRate)
  const durationSec = samples.length / sampleRate
  const sorted = [...levels].sort((a, b) => a - b)
  const noise = sorted[Math.floor(sorted.length * 0.1)] ?? 0
  const peak = sorted[Math.floor(sorted.length * 0.95)] ?? 0
  // 마이크마다 소음과 음량이 달라서 고정값 대신 그 녹음의 소음~최대 음량 사이에 기준을 둔다.
  const threshold = Math.max(0.006, noise + (peak - noise) * 0.12)
  const voiced = levels.map((l) => l > threshold)
  // 딸깍 소리 같은 아주 짧은 잡음(60ms 미만)은 말소리로 보지 않는다.
  const isSpeech = voiced.map((v, i) => {
    if (!v) return false
    let a = i
    let b = i
    while (a > 0 && voiced[a - 1]) a--
    while (b < voiced.length - 1 && voiced[b + 1]) b++
    return b - a + 1 >= 3
  })
  const first = isSpeech.indexOf(true)
  if (first < 0) return { durationSec, onsetSec: null, endSec: null, pauseCount: 0 }
  const last = isSpeech.lastIndexOf(true)
  let pauseCount = 0
  let silent = 0
  for (let i = first; i <= last; i++) {
    if (!isSpeech[i]) {
      silent++
      continue
    }
    if (silent * FRAME_SEC >= minPauseSec - 1e-9) pauseCount++
    silent = 0
  }
  return { durationSec, onsetSec: first * FRAME_SEC, endSec: (last + 1) * FRAME_SEC, pauseCount }
}
