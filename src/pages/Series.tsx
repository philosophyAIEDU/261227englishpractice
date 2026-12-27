import { Link, useParams } from 'react-router'
import { ArrowLeft, Clapperboard, Clock } from 'lucide-react'
import { Checklist, useChecklist } from '../components/Checklist'
import { External, LinkButton, PageHeader } from '../components/ui'
import { series } from '../content'
import { ko } from '../i18n/ko'
import { NotFound } from './NotFound'

const t = ko.series

function Video({ url }: { url: string }) {
  if (url)
    return (
      <External href={url} button>
        {t.watch}
      </External>
    )
  return (
    <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-gold px-4 font-semibold text-gold-deep">
      <Clock size={18} aria-hidden />
      {t.soon}
    </span>
  )
}

export function Series() {
  const { done } = useChecklist()
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} />
      <ol className="grid gap-4 md:grid-cols-2">
        {series.map((e) => (
          <li key={e.episode} className="card flex flex-col p-6">
            <p className="flex items-center gap-2 font-semibold text-gold-deep">
              <Clapperboard size={20} aria-hidden />
              {t.episode(e.episode)}
            </p>
            <h2 className="mt-1 text-xl">{e.title}</h2>
            <p className="mt-2 mb-4 text-soft">{e.summary}</p>
            <div className="mt-auto flex flex-wrap items-center gap-3">
              <LinkButton to={`/series/${e.episode}`} look="outline">
                {t.open}
              </LinkButton>
              <Video url={e.youtubeUrl} />
              <span className="text-[0.95rem] text-soft">{t.progress(e.checklist.filter((c) => done.has(c.id)).length, e.checklist.length)}</span>
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}

export function Episode() {
  const { episode } = useParams()
  const e = series.find((x) => String(x.episode) === episode)
  if (!e) return <NotFound />
  return (
    <article className="mx-auto max-w-3xl">
      <Link to="/series" className="mb-4 inline-flex min-h-11 items-center gap-1 underline underline-offset-4">
        <ArrowLeft size={18} aria-hidden />
        {t.back}
      </Link>
      <PageHeader title={`${t.episode(e.episode)}. ${e.title}`} lead={e.summary}>
        <div className="mt-5">
          <Video url={e.youtubeUrl} />
        </div>
      </PageHeader>
      <div className="space-y-5">
        <section className="card p-6">
          <h2 className="text-xl">{t.checklist}</h2>
          <div className="mt-2">
            <Checklist items={e.checklist} />
          </div>
        </section>
        <section className="card p-6">
          <h2 className="text-xl">{t.features}</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {e.features.map((f) => (
              <LinkButton key={f.label} to={f.to} look="outline">
                {f.label}
              </LinkButton>
            ))}
          </div>
        </section>
        <section className="card p-6">
          <h2 className="text-xl">
            {t.experiment}: {e.experiment.title}
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-6">
            {e.experiment.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
      </div>
    </article>
  )
}
