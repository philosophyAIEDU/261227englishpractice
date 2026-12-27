import { diffWords } from '../lib/textDiff'
import { ko } from '../i18n/ko'

const t = ko.transcript
// 색을 구분하기 어려운 사람도 읽을 수 있도록 색과 함께 기호와 선 모양을 쓴다.
const looks = {
  match: '',
  missing: 'rounded bg-warn-pale px-1 text-warn underline decoration-dashed decoration-2 underline-offset-4',
  extra: 'rounded bg-navy-pale px-1 text-navy line-through decoration-2',
}
const marks = { match: '', missing: '?', extra: '+' }

export function TranscriptDiff({ reference, spoken }: { reference: string; spoken: string }) {
  const tokens = diffWords(reference, spoken)
  const missing = tokens.filter((x) => x.kind === 'missing').length
  return (
    <div className="space-y-3">
      <p className="en text-xl leading-loose" lang="en" data-testid="diff">
        {tokens.map((x, i) => (
          <span key={i}>
            <span className={looks[x.kind]} data-kind={x.kind}>
              {x.kind !== 'match' && (
                <>
                  <span aria-hidden className="mr-0.5 font-sans text-sm font-bold">
                    {marks[x.kind]}
                  </span>
                  <span className="sr-only">({t[x.kind]}) </span>
                </>
              )}
              {x.text}
            </span>{' '}
          </span>
        ))}
      </p>
      <p className="font-semibold">{missing === 0 ? t.allMatch : t.someMissing(missing)}</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <li>
          <span className="en">word</span> {t.match}
        </li>
        <li>
          <span className={looks.missing}>
            <b aria-hidden>?</b> word
          </span>{' '}
          {t.missing}
        </li>
        <li>
          <span className={looks.extra}>
            <b aria-hidden>+</b> word
          </span>{' '}
          {t.extra}
        </li>
      </ul>
    </div>
  )
}
