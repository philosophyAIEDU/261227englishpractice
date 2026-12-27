import { Link, useParams } from 'react-router'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { LinkButton, PageHeader, Table } from '../components/ui'
import { tips } from '../content'
import { ko } from '../i18n/ko'
import { NotFound } from './NotFound'

const t = ko.tips

export function StudyTips() {
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} />
      <ol className="card divide-y divide-line">
        {tips.map((tip) => (
          <li key={tip.slug}>
            <Link to={`/tips/${tip.slug}`} className="flex items-center gap-4 p-5 hover:bg-gold-pale sm:px-7">
              <span className="flex-1">
                <span className="block text-xl font-bold">{tip.title}</span>
                <span className="mt-1 block text-soft">{tip.summary}</span>
              </span>
              <ChevronRight aria-hidden className="shrink-0 text-gold-deep" />
            </Link>
          </li>
        ))}
      </ol>
    </>
  )
}

export function StudyTip() {
  const { slug } = useParams()
  const tip = tips.find((x) => x.slug === slug)
  if (!tip) return <NotFound />
  return (
    <article className="mx-auto max-w-3xl">
      <Link to="/tips" className="mb-4 inline-flex min-h-11 items-center gap-1 underline underline-offset-4">
        <ArrowLeft size={18} aria-hidden />
        {t.back}
      </Link>
      <PageHeader title={tip.title} lead={tip.summary} />
      {tip.sections.map((s) => (
        <section key={s.heading} className="mt-10 space-y-4">
          <h2 className="text-2xl">{s.heading}</h2>
          {s.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {s.list && (
            <ul className="list-disc space-y-2 pl-6 marker:text-gold">
              {s.list.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
          {s.examples && (
            <dl className="space-y-4 border-l-4 border-navy pl-5">
              {s.examples.map((e) => (
                <div key={e.en}>
                  <dt className="en text-xl" lang="en">
                    {e.en}
                  </dt>
                  <dd className="text-soft">{e.ko}</dd>
                </div>
              ))}
            </dl>
          )}
          {s.table && <Table caption={s.heading} head={s.table.headers} rows={s.table.rows} />}
        </section>
      ))}
      <LinkButton to={tip.cta.to} className="mt-10">
        {tip.cta.label}
      </LinkButton>
      {tip.background.length > 0 && (
        <details className="mt-10 rounded-xl border border-line bg-paper px-5 py-2">
          <summary className="min-h-11 content-center font-semibold">{t.background}</summary>
          <dl className="space-y-3 pt-1 pb-3">
            {tip.background.map((b) => (
              <div key={b.term}>
                <dt className="font-semibold">{b.term}</dt>
                <dd>{b.plain}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </article>
  )
}
