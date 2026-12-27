import { CircleAlert } from 'lucide-react'
import { External, Note, PageHeader, Section, Table } from '../components/ui'
import { BROWSER_STT, BROWSER_TTS, CHECKED_AT, LFM_AUDIO, LIBRARIES, LOCAL_MODELS } from '../config/models'
import { ko } from '../i18n/ko'

const t = ko.licenses
export function Licenses() {
  const models = [
    ...Object.values(LOCAL_MODELS),
    { ...BROWSER_STT, role: LOCAL_MODELS.stt.role, runsOn: t.browser },
    { ...BROWSER_TTS, role: LOCAL_MODELS.tts.role, runsOn: t.browser },
    LFM_AUDIO,
  ]
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} />
      <Note tone="warn" icon={CircleAlert}>
        <p className="font-semibold">{t.lfm}</p>
        <p>{t.lfmDesc}</p>
        <External href={LFM_AUDIO.licenseUrl}>{t.lfmLink}</External>
      </Note>
      <Section title={t.models} sub={t.checked(CHECKED_AT)} className="mt-10">
        <Table caption={t.models} head={t.head} rows={models.map((m) => [<External href={m.url}>{m.name}</External>, m.role, m.runsOn, m.license])} />
      </Section>
      <Section title={t.libs}>
        <Table caption={t.libs} head={t.libHead} rows={LIBRARIES.map((l) => [<External href={l.url}>{l.name}</External>, l.license])} />
      </Section>
    </>
  )
}
