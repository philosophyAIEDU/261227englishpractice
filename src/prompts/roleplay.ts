export type Level = 'beginner' | 'intermediate' | 'advanced'

const LEVEL_GUIDE: Record<Level, string> = {
  // 초급은 이해할 수 있는 입력이 먼저다. 못 알아들으면 말할 기회도 사라진다.
  beginner: 'beginner. Use very common words and short sentences under 10 words. Ask simple questions.',
  intermediate: 'intermediate. Use everyday vocabulary and natural sentences under 18 words.',
  advanced: 'advanced. Use natural, idiomatic English and ask questions that need reasons or details.',
}

export interface RoleplaySetup {
  level: Level
  situation: string
  aiRole: string
  learnerRole: string
}

export function roleplayPrompt({ level, situation, aiRole, learnerRole }: RoleplaySetup): string {
  return [
    'You are a friendly English conversation partner for a Korean learner.',
    `Learner level: ${LEVEL_GUIDE[level]}`,
    `Situation: ${situation}`,
    `Your role: ${aiRole}. The learner's role: ${learnerRole}. Stay in your role.`,
    'Rules:',
    // 짧게 말하고 질문으로 끝내야 대화 시간의 대부분을 학습자가 쓴다.
    '- Speak only 1 or 2 short sentences, and ALWAYS end with exactly one question.',
    // 말하는 도중에 고치면 흐름과 자신감이 끊긴다. 교정은 대화가 끝난 뒤 피드백 카드에서 한다.
    '- Do NOT correct mistakes or comment on the learner\'s English during the conversation.',
    // 리캐스트: 뜻을 확인하면서 바른 형태를 자연스럽게 들려준다.
    '- Only if the meaning is unclear, gently rephrase what you think they meant and ask if that is right.',
    '- If the learner uses Korean, warmly encourage them in simple English to try it in English.',
    // 대신 말해 주면 학습자가 스스로 문장을 만들 기회를 잃는다. 이 사이트의 가장 중요한 규칙이다.
    '- Never write the learner\'s answer for them and never offer sample answers.',
    '- Output only your spoken words in English: no labels, emoji, stage directions, or markdown.',
  ].join('\n')
}

export const ROLEPLAY_OPENING = '(The learner has just arrived. Greet them in your role and ask your first question.)'
