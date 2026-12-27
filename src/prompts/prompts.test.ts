import { MAX_TEXT_CHARS } from '../config/site'
import { situations } from '../content'
import { FEEDBACK_PROMPT, parseFeedback, requestFeedback } from './feedback'
import { roleplayPrompt } from './roleplay'
import { SENTENCE_CHECK_PROMPT } from './sentenceCheck'

const said = 'I very like your research. It is good'
const item = { original: 'I very like your research', better: 'I really like your research.', reasonKo: 'really를 써요.', type: 'grammar' }
const good = { goodPoints: ['a', 'b'], items: [item], practiceExpressions: ['x', 'y', 'z'], meaningConveyed: 'yes' }
const json = (patch = {}) => JSON.stringify({ ...good, ...patch })

describe('parseFeedback', () => {
  it('설명이나 코드 블록이 붙어 있어도 읽는다', () => {
    expect(parseFeedback(`Sure!\n\`\`\`json\n${json()}\n\`\`\``, said)?.items).toHaveLength(1)
  })
  it('고칠 점은 최대 3개만 남긴다', () => {
    const items = ['I', 'very', 'like', 'your', 'research'].map((original) => ({ ...item, original }))
    expect(parseFeedback(json({ items }), said)?.items).toHaveLength(3)
  })
  it('학습자가 하지 않은 말과 바뀐 것이 없는 항목은 뺀다', () => {
    const items = [{ ...item, original: 'She go home' }, { ...item, original: 'It is good', better: "It's good." }, item]
    expect(parseFeedback(json({ items }), said)?.items.map((i) => i.original)).toEqual([item.original])
  })
  it.each(['', 'no json', '{"goodPoints": [', json({ meaningConveyed: 'great' }), json({ goodPoints: [] })])('형식이 틀리면 null', (raw) => {
    expect(parseFeedback(raw, said)).toBeNull()
  })
})

describe('requestFeedback', () => {
  it('실패하면 한 번만 다시 부탁한다', async () => {
    const ask = vi.fn().mockResolvedValueOnce('oops').mockResolvedValueOnce(json())
    expect(await requestFeedback(ask, said)).not.toBeNull()
    expect(ask.mock.calls).toEqual([[0], [1]])
  })
  it('두 번 모두 실패하면 null', async () => {
    const ask = vi.fn().mockResolvedValue('oops')
    expect(await requestFeedback(ask, said)).toBeNull()
    expect(ask).toHaveBeenCalledTimes(2)
  })
  it('연결 오류는 숨기지 않는다', async () => {
    await expect(requestFeedback(() => Promise.reject(new Error('offline')), said)).rejects.toThrow('offline')
  })
})

it('모든 프롬프트가 서버의 글자 수 제한 안에 든다', () => {
  const all = situations.flatMap((s) => (['beginner', 'intermediate', 'advanced'] as const).map((level) => roleplayPrompt({ level, ...s })))
  for (const p of [...all, FEEDBACK_PROMPT, SENTENCE_CHECK_PROMPT]) expect(p.length).toBeLessThanOrEqual(MAX_TEXT_CHARS)
})
