export type StepId = 'listen' | 'shadow' | 'make' | 'talk' | 'feedback' | 'again'
/** 이 단계에서 주로 말하는 사람. AI가 도와줘도 끝은 늘 학습자 혼자라는 점을 지도에서 보여 준다. */
export type Speaker = 'ai' | 'me' | 'both'

export const STEPS: { id: StepId; to: string; speaker: Speaker; needsLocal: boolean; minutes: number }[] = [
  { id: 'listen', to: '/practice/listen', speaker: 'ai', needsLocal: false, minutes: 1 },
  { id: 'shadow', to: '/practice/shadow', speaker: 'me', needsLocal: false, minutes: 3 },
  { id: 'make', to: '/practice/make', speaker: 'me', needsLocal: false, minutes: 3 },
  { id: 'talk', to: '/practice/talk', speaker: 'both', needsLocal: true, minutes: 3 },
  { id: 'feedback', to: '/practice/feedback', speaker: 'ai', needsLocal: true, minutes: 2 },
  { id: 'again', to: '/practice/again', speaker: 'me', needsLocal: false, minutes: 1 },
]
