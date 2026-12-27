import { CircleAlert, FlaskConical } from 'lucide-react'
import { CopyCommand, External, Note, PageHeader, Section } from '../components/ui'
import { LFM_AUDIO, MOSHI } from '../config/models'
import { ko } from '../i18n/ko'

const t = ko.lab
export function Lab() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.title} lead={t.lead} />
      <Note icon={FlaskConical}>{t.status}</Note>
      <Section title={t.know} className="mt-10">
        <ul className="list-disc space-y-2 pl-6 marker:text-gold">
          {t.knowItems.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
        <div className="mt-5">
          <Note tone="warn" icon={CircleAlert}>
            <p>{ko.licenses.lfmDesc}</p>
            <External href={LFM_AUDIO.licenseUrl}>{ko.licenses.lfmLink}</External>
          </Note>
        </div>
      </Section>
      <Section title={t.how}>
        <ol className="list-decimal space-y-2 pl-6">
          {t.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <div className="my-5">
          <CopyCommand command={t.command} />
          <p className="mt-2 text-soft">
            {LFM_AUDIO.sizeNote}. {t.unverified}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <External href={LFM_AUDIO.url} button>
            {t.card}
          </External>
          <External href={LFM_AUDIO.ggufUrl} button>
            {t.gguf}
          </External>
        </div>
      </Section>
      <Section title={t.moshi}>
        <p className="mb-2">{t.moshiDesc}</p>
        <External href={MOSHI.faqUrl}>{t.moshiLink}</External>
      </Section>
    </div>
  )
}
