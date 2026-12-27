import { containsExpression, countWords, diffWords, normalize } from './textDiff'

const kinds = (a: string, b: string) => diffWords(a, b).map((t) => `${t.kind[0]}:${t.text}`)
const allMatch = (a: string, b: string) => diffWords(a, b).every((t) => t.kind === 'match')

describe('diffWords', () => {
  it('대소문자와 문장부호를 무시한다', () => {
    expect(allMatch('Hello, my name is Mina!', 'hello my name is mina')).toBe(true)
  })
  it.each([
    ["I'm from Korea.", 'I am from Korea'],
    ['I’m from Korea.', "I'm from Korea"],
    ["I don't know", 'I do not know'],
    ["I can't go", 'I cannot go'],
    ["We won't wait", 'we will not wait'],
    ["They've left and she'll stay", 'They have left and she will stay'],
    ["It's cold", 'it is cold'],
    ["I'd like that", 'I would like that'],
  ])('축약형을 같게 본다: %s', (a, b) => {
    expect(allMatch(a, b)).toBe(true)
    expect(allMatch(b, a)).toBe(true)
  })
  it('소유격은 축약형으로 풀지 않는다', () => {
    expect(allMatch("Mina's book", 'Mina is book')).toBe(false)
  })
  it('누락과 추가를 구분한다', () => {
    expect(kinds('I really like your research', 'I like your new research')).toEqual(['m:I', 'm:really', 'm:like', 'm:your', 'e:new', 'm:research'])
    expect(diffWords('I really like it', 'I like it')[1]).toEqual({ kind: 'missing', text: 'really' })
  })
  it('축약형을 통째로 빠뜨려도 한 번만 표시한다', () => {
    expect(kinds("I'm happy", 'happy')).toEqual(["m:I'm", 'm:happy'])
  })
  it('빈 받아쓰기도 다룬다', () => {
    expect(diffWords('Good morning', '').map((t) => t.kind)).toEqual(['missing', 'missing'])
  })
})

it('단어 수를 센다', () => {
  expect(countWords("I'm fine -- thank you!")).toBe(4)
  expect(countWords('')).toBe(0)
})
it('정규화', () => {
  expect(normalize("  It's  OK. ")).toBe('it is ok')
})
it('빈칸이 있는 표현을 찾는다', () => {
  expect(containsExpression("Hi! I'm really interested in old maps.", "I'm really interested in...")).toBe(true)
  expect(containsExpression('I used to run, but now I swim', 'I used to..., but now...')).toBe(true)
  expect(containsExpression('but now I used to', 'I used to..., but now...')).toBe(false)
  expect(containsExpression('I sank', 'an')).toBe(false)
  expect(containsExpression('anything', '...')).toBe(false)
})
