export type DiffKind = 'match' | 'missing' | 'extra'
export interface DiffToken {
  kind: DiffKind
  text: string
}

// 말로는 구분되지 않는 표기 차이를 오류로 보이지 않게 하려고 축약형을 풀어 비교한다.
const CONTRACTIONS: Record<string, string> = {
  "won't": 'will not',
  "can't": 'can not',
  cannot: 'can not',
  "shan't": 'shall not',
  "let's": 'let us',
  gonna: 'going to',
  wanna: 'want to',
  gotta: 'got to',
}
const SUFFIXES: [RegExp, string][] = [
  [/n't$/, ' not'],
  [/'re$/, ' are'],
  [/'ve$/, ' have'],
  [/'ll$/, ' will'],
  [/'m$/, ' am'],
]
// 's와 'd는 뜻이 둘 이상이라(is/has, would/had) 소유격과 헷갈리지 않는 대명사류에만 적용한다.
const S_WORDS = /^(it|he|she|that|there|here|what|who|where|how|when)'s$/
const D_WORDS = /^(i|you|he|she|it|we|they|that|who|there)'d$/

function expand(word: string): string[] {
  const whole = CONTRACTIONS[word]
  if (whole) return whole.split(' ')
  for (const [re, to] of SUFFIXES) if (re.test(word)) return word.replace(re, to).split(' ')
  if (S_WORDS.test(word)) return [word.slice(0, -2), 'is']
  if (D_WORDS.test(word)) return [word.slice(0, -2), 'would']
  return [word]
}

interface Word {
  raw: string
  keys: string[]
}

function words(text: string): Word[] {
  return text
    .normalize('NFKC')
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[-–—/]/g, ' ')
    .split(/\s+/)
    .map((raw) => ({ raw, key: raw.toLowerCase().replace(/[^\p{L}\p{N}']/gu, '').replace(/^'+|'+$/g, '') }))
    .filter((w) => w.key !== '')
    .map((w) => ({ raw: w.raw, keys: expand(w.key) }))
}

export function normalize(text: string): string {
  return words(text)
    .flatMap((w) => w.keys)
    .join(' ')
}

export function countWords(text: string): number {
  return words(text).length
}

/** 원문과 받아쓰기를 단어 단위로 비교한다(LCS). missing은 원문에만, extra는 받아쓰기에만 있는 단어다. */
export function diffWords(reference: string, spoken: string): DiffToken[] {
  const flat = (list: Word[]) => list.flatMap((w, i) => w.keys.map((key) => ({ key, word: i })))
  const refWords = words(reference)
  const spkWords = words(spoken)
  const a = flat(refWords)
  const b = flat(spkWords)
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i]![j] = a[i]!.key === b[j]!.key ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!)

  const out: DiffToken[] = []
  const last = { match: -1, missing: -1, extra: -1 }
  // 축약형 하나가 두 단어로 풀리므로, 같은 원래 단어는 화면에 한 번만 내보낸다.
  const push = (kind: DiffKind, index: number, raw: string) => {
    if (last[kind] === index && out.at(-1)?.kind === kind) return
    last[kind] = index
    out.push({ kind, text: raw })
  }
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i]!.key === b[j]!.key) {
      push('match', a[i]!.word, refWords[a[i]!.word]!.raw)
      i++
      j++
    } else if (i < a.length && (j >= b.length || dp[i + 1]![j]! >= dp[i]![j + 1]!)) {
      push('missing', a[i]!.word, refWords[a[i]!.word]!.raw)
      i++
    } else {
      push('extra', b[j]!.word, spkWords[b[j]!.word]!.raw)
      j++
    }
  }
  return out
}

/** 복습 카드 표현을 실제로 말했는지 확인한다. "..."은 아무 말이나 들어갈 수 있는 자리다. */
export function containsExpression(spoken: string, expression: string): boolean {
  const target = ` ${normalize(spoken)} `
  const parts = expression
    .split(/\.{2,}|…|~|_{2,}/)
    .map(normalize)
    .filter((p) => p !== '')
  if (parts.length === 0) return false
  let from = 0
  for (const part of parts) {
    const at = target.indexOf(` ${part} `, from)
    if (at < 0) return false
    from = at + part.length
  }
  return true
}
