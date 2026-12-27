import type { PracticeSession } from '../db/types'
import { saveFeedback } from '../db'
import { conversationForFeedback, FEEDBACK_JSON_SCHEMA, FEEDBACK_PROMPT, requestFeedback, type SessionFeedback } from '../prompts/feedback'
import { SENTENCE_CHECK_PROMPT } from '../prompts/sentenceCheck'
import { localProvider } from './providers/local'
import type { ChatMessage } from './providers/types'

const inflight = new Map<string, Promise<SessionFeedback | null>>()

/** 같은 연습에 피드백을 두 번 요청하지 않는다. 화면이 다시 그려져도 카드가 겹쳐 쌓이면 안 된다. */
export function createFeedback(session: PracticeSession): Promise<SessionFeedback | null> {
  const running = inflight.get(session.id)
  if (running) return running
  const job = (async () => {
    const mode = session.kind === 'talk' ? 'feedback' : 'sentence-check'
    const turns = session.turns ?? [{ role: 'user' as const, text: session.transcript }]
    const messages: ChatMessage[] = [
      { role: 'system', content: mode === 'feedback' ? FEEDBACK_PROMPT : SENTENCE_CHECK_PROMPT },
      ...conversationForFeedback(turns, session.reference).map((content) => ({ role: 'user' as const, content })),
    ]
    const feedback = await requestFeedback(
      // think:false와 format을 함께 쓸 때 JSON이 깨진다는 보고가 있어, 두 번째에는 format 없이 부탁한다.
      (attempt) => localProvider.chat(messages, { mode, schema: attempt === 0 ? FEEDBACK_JSON_SCHEMA : undefined }),
      session.transcript,
    )
    if (feedback) await saveFeedback(session.id, feedback)
    return feedback
  })().finally(() => inflight.delete(session.id))
  inflight.set(session.id, job)
  return job
}
