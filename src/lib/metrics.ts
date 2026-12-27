import type { SpeechAnalysis } from '../audio/analysis'
import { countWords } from './textDiff'

export interface SpeechMetrics {
  pauseCount: number
  words: number
  /** 분당 단어 수. 말한 시간이 너무 짧으면 의미가 없어 null */
  wpm: number | null
  speakingSec: number
  /** AI 질문이 끝난 뒤 말을 시작하기까지. 질문이 없는 연습은 null */
  firstResponseSec: number | null
}

/** 누르고 말하기 방식이라, 버튼을 누르기까지의 시간과 녹음 속 첫 말소리까지의 시간을 더해야 실제 반응 시간이 된다. */
export function firstResponseSec(promptEndedAt: number | null, recordStartedAt: number, onsetSec: number | null): number | null {
  if (promptEndedAt === null || onsetSec === null) return null
  return Math.max(0, (recordStartedAt - promptEndedAt) / 1000 + onsetSec)
}

export function computeMetrics(transcript: string, analysis: SpeechAnalysis | null, responseSec: number | null = null): SpeechMetrics {
  const words = countWords(transcript)
  const speakingSec = analysis && analysis.onsetSec !== null && analysis.endSec !== null ? analysis.endSec - analysis.onsetSec : 0
  return {
    pauseCount: analysis?.pauseCount ?? 0,
    words,
    wpm: speakingSec >= 1 && words > 0 ? Math.round((words / speakingSec) * 60) : null,
    speakingSec: Math.round(speakingSec * 10) / 10,
    firstResponseSec: responseSec === null ? null : Math.round(responseSec * 10) / 10,
  }
}

/** 여러 번 말한 연습(역할극)을 한 번의 기록으로 합친다. */
export function mergeMetrics(list: SpeechMetrics[]): SpeechMetrics {
  const sum = (f: (m: SpeechMetrics) => number) => list.reduce((t, m) => t + f(m), 0)
  const speakingSec = sum((m) => m.speakingSec)
  const timedWords = sum((m) => (m.speakingSec > 0 ? m.words : 0))
  const responses = list.map((m) => m.firstResponseSec).filter((v): v is number => v !== null)
  return {
    pauseCount: sum((m) => m.pauseCount),
    words: sum((m) => m.words),
    wpm: speakingSec >= 1 && timedWords > 0 ? Math.round((timedWords / speakingSec) * 60) : null,
    speakingSec: Math.round(speakingSec * 10) / 10,
    firstResponseSec: responses.length ? Math.round((responses.reduce((a, b) => a + b, 0) / responses.length) * 10) / 10 : null,
  }
}
