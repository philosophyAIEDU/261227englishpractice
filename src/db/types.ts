import type { SpeechMetrics } from '../lib/metrics'
import type { FeedbackItem, SessionFeedback } from '../prompts/feedback'

export type SessionKind = 'listen' | 'shadow' | 'make' | 'talk' | 'again' | 'baseline' | 'checkpoint'
export type Meaning = 'yes' | 'mostly' | 'not-yet'

export interface Turn {
  role: 'assistant' | 'user'
  text: string
}

export interface PracticeSession {
  id: string
  kind: SessionKind
  createdAt: number
  title: string
  transcript: string
  reference?: string
  metrics?: SpeechMetrics
  turns?: Turn[]
  feedback?: SessionFeedback
  meaningAi?: Meaning
  meaningSelf?: Meaning
  /** 이 연습에서 실제로 쓴 복습 카드 표현 */
  usedExpressions?: string[]
  /** ⑥에서 비교한 첫 시도 */
  firstSessionId?: string
}

export interface Recording {
  id: string
  sessionId: string
  createdAt: number
  blob: Blob
}

export interface ReviewCard {
  id: string
  /** 같은 표현이 두 번 저장되지 않게 하는 정규화된 키 */
  key: string
  en: string
  noteKo?: string
  createdAt: number
  stage: number
  dueAt: number
  reviewedAt?: number
}

export interface Mistake {
  id: string
  sessionId: string
  createdAt: number
  type: FeedbackItem['type']
  original: string
  better: string
  reasonKo: string
}

export interface ChecklistItem {
  id: string
  doneAt: number
}
