import { z } from 'zod'
import type { Turn } from '../db/types'
import { normalize } from '../lib/textDiff'

export const feedbackItemSchema = z.object({
  original: z.string().trim().min(1),
  better: z.string().trim().min(1),
  reasonKo: z.string().trim().min(1),
  type: z.enum(['grammar', 'word-choice', 'naturalness', 'clarity']),
})

export const MAX_ITEMS = 3
export const sessionFeedbackSchema = z.object({
  // 모델이 개수를 넘기는 일은 흔하다. 전체를 버리는 대신 앞에서부터 필요한 만큼만 쓴다.
  goodPoints: z.array(z.string().trim().min(1)).min(1).transform((v) => v.slice(0, 2)),
  items: z.array(feedbackItemSchema).transform((v) => v.slice(0, MAX_ITEMS)),
  practiceExpressions: z.array(z.string().trim().min(1)).min(1).transform((v) => v.slice(0, 3)),
  meaningConveyed: z.enum(['yes', 'mostly', 'not-yet']),
})

export type FeedbackItem = z.infer<typeof feedbackItemSchema>
export type SessionFeedback = z.infer<typeof sessionFeedbackSchema>

/** Ollama의 format에 넘기는 JSON 스키마 */
export const FEEDBACK_JSON_SCHEMA = {
  type: 'object',
  properties: {
    goodPoints: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 },
    items: {
      type: 'array',
      maxItems: MAX_ITEMS,
      items: {
        type: 'object',
        properties: {
          original: { type: 'string' },
          better: { type: 'string' },
          reasonKo: { type: 'string' },
          type: { type: 'string', enum: ['grammar', 'word-choice', 'naturalness', 'clarity'] },
        },
        required: ['original', 'better', 'reasonKo', 'type'],
      },
    },
    practiceExpressions: { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 3 },
    meaningConveyed: { type: 'string', enum: ['yes', 'mostly', 'not-yet'] },
  },
  required: ['goodPoints', 'items', 'practiceExpressions', 'meaningConveyed'],
}

export const FEEDBACK_PROMPT = [
  'You are a warm English teacher for a Korean learner. You will read a conversation. Give feedback ONLY on the learner\'s lines.',
  'The lines come from speech recognition, so ignore punctuation, capitalization, and words that look like recognition errors.',
  'Return ONE JSON object and nothing else, with these keys:',
  // 잘한 점을 먼저, 구체적으로 말해야 다음에도 그 표현을 다시 쓴다.
  '- goodPoints: exactly 2 specific things the learner did well, written in Korean (polite 해요체). Quote their words when useful.',
  // 한 번에 많이 고치면 아무것도 남지 않는다. 뜻 전달에 가장 큰 영향을 주는 것만 고른다.
  '- items: at most 3 corrections, the most useful first. Use an empty list if nothing needs fixing.',
  '  - original: copy the learner\'s exact words. Never invent a sentence they did not say.',
  '  - better: a natural version that keeps the learner\'s meaning and level.',
  '  - reasonKo: one short Korean sentence explaining why.',
  '  - type: "grammar", "word-choice", "naturalness", or "clarity".',
  '- practiceExpressions: exactly 3 short reusable English expressions for this topic.',
  '- meaningConveyed: "yes", "mostly", or "not-yet".',
].join('\n')

export function conversationForFeedback(turns: Turn[], task?: string): string[] {
  const lines = turns.map((t) => `${t.role === 'user' ? 'Learner' : 'Partner'}: ${t.text}`)
  return [...(task ? [`Task given to the learner: ${task}`] : []), ...lines, 'Now return the feedback JSON.']
}

/** 모델이 JSON 앞뒤에 붙이는 설명이나 코드 블록 표시는 걷어내고 읽는다. */
export function parseFeedback(raw: string, learnerText: string): SessionFeedback | null {
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  let json: unknown
  try {
    json = JSON.parse(raw.slice(start, end + 1))
  } catch {
    return null
  }
  const result = sessionFeedbackSchema.safeParse(json)
  if (!result.success) return null
  const said = ` ${normalize(learnerText)} `
  return {
    ...result.data,
    // 하지 않은 말을 고쳐 주거나 똑같은 문장을 돌려주는 항목은 학습자를 헷갈리게 하므로 뺀다.
    items: result.data.items.filter((i) => said.includes(` ${normalize(i.original)} `) && normalize(i.original) !== normalize(i.better)),
  }
}

export type AskModel = (attempt: number) => Promise<string>

/** 형식이 틀리면 한 번만 다시 부탁한다. 그래도 안 되면 null. 연결 오류는 그대로 던진다. */
export async function requestFeedback(ask: AskModel, learnerText: string): Promise<SessionFeedback | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const parsed = parseFeedback(await ask(attempt), learnerText)
    if (parsed) return parsed
  }
  return null
}
