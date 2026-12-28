export type StepId = 'listen' | 'shadow' | 'make' | 'talk' | 'feedback' | 'again'
/** 이 단계에서 주로 말하는 사람. AI가 도와줘도 끝은 늘 학습자 혼자라는 점을 지도에서 보여 준다. */
export type Speaker = 'ai' | 'me' | 'both'

/** parts: 이 단계에서 일하는 AI. 원리 화면의 표에 쓴다. */
export const STEPS: { id: StepId; to: string; speaker: Speaker; needsLocal: boolean; minutes: number; parts: ('stt' | 'chat' | 'tts')[] }[] = [
  { id: 'listen', parts: ['tts'], to: '/practice/listen', speaker: 'ai', needsLocal: false, minutes: 1 },
  { id: 'shadow', parts: ['tts', 'stt'], to: '/practice/shadow', speaker: 'me', needsLocal: false, minutes: 3 },
  { id: 'make', parts: ['stt', 'tts'], to: '/practice/make', speaker: 'me', needsLocal: false, minutes: 3 },
  { id: 'talk', parts: ['stt', 'chat', 'tts'], to: '/practice/talk', speaker: 'both', needsLocal: true, minutes: 3 },
  { id: 'feedback', parts: ['chat', 'tts'], to: '/practice/feedback', speaker: 'ai', needsLocal: true, minutes: 2 },
  { id: 'again', parts: ['stt'], to: '/practice/again', speaker: 'me', needsLocal: false, minutes: 1 },
]
