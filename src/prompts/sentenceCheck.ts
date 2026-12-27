import { FEEDBACK_PROMPT } from './feedback'

/** 문장 만들기도 같은 카드 모양으로 피드백을 보여 주므로 규칙을 공유하고, 과제에 맞는 기준만 더한다. */
export const SENTENCE_CHECK_PROMPT = [
  FEEDBACK_PROMPT,
  // 과제의 핵심 표현을 시도한 것 자체를 알아봐 줘야 새 표현을 계속 시험해 본다.
  'The learner spoke alone for about 30 seconds on a task. If they tried the target expression, mention it in goodPoints.',
  // 모범 답안을 통째로 주면 다음 단계(AI 없이 다시 말하기)가 외우기로 바뀐다.
  'Do not write a full model answer.',
].join('\n')
