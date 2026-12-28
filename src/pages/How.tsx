import { AudioLines, Bot, Brain, CircleAlert, Ear, ShieldCheck, Type, User, Volume2, type LucideIcon } from 'lucide-react'
import { External, LinkButton, Note, PageHeader, Section, Table } from '../components/ui'
import { LOCAL_MODELS, MODEL_FOLDERS } from '../config/models'
import { STEPS } from '../config/steps'
import { ko, type FlowItem } from '../i18n/ko'

const t = ko.how
type Part = 'stt' | 'chat' | 'tts'
const PARTS: Part[] = ['stt', 'chat', 'tts']
const ICONS: Record<Part, LucideIcon> = { stt: Ear, chat: Brain, tts: Volume2 }
const WAVE = [5, 11, 18, 9, 22, 14, 26, 12, 19, 7, 16, 24, 10, 20, 13, 6]

/** 실제 음성이 아니라 "소리"라는 것을 보여 주는 그림이다. */
function Wave() {
  return (
    <svg viewBox="0 0 128 30" className="h-10 w-full max-w-40" aria-hidden>
      {WAVE.map((h, i) => (
        <rect key={i} x={i * 8 + 2} y={15 - h / 2} width="4" height={h} rx="2" fill="currentColor" />
      ))}
    </svg>
  )
}

function FlowCard({ item }: { item: FlowItem }) {
  const mine = item.who === 'me'
  const Icon = item.model ? ICONS[item.model] : User
  const Form = item.form === 'sound' ? AudioLines : Type
  return (
    <li className={`card relative flex flex-col border-t-[6px] p-4 ${mine ? 'border-t-navy' : 'border-t-gold'}`}>
      <p className={`flex items-center gap-2 text-lg font-bold ${mine ? 'text-navy' : 'text-gold-deep'}`}>
        <Icon size={24} aria-hidden />
        {item.part}
      </p>
      {item.model && <p className="text-[0.95rem] text-soft">{LOCAL_MODELS[item.model].name}</p>}
      <p className="mt-1">{item.act}</p>
      <div className={`mt-auto pt-4 ${mine ? 'text-navy' : 'text-gold-deep'}`}>
        <p className="flex items-center gap-1 text-[0.9rem] font-semibold">
          <Form size={16} aria-hidden />
          {item.form === 'sound' ? t.sound : t.textForm}
        </p>
        {item.form === 'sound' ? (
          <Wave />
        ) : (
          <p className="en leading-snug" lang="en">
            {item.data}
          </p>
        )}
      </div>
    </li>
  )
}

export function How() {
  const names: Record<string, string> = { stt: LOCAL_MODELS.stt.name, chat: LOCAL_MODELS.chat.name, tts: LOCAL_MODELS.tts.name, hf: MODEL_FOLDERS.huggingface, ollama: MODEL_FOLDERS.ollama }
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => names[k] ?? '')
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} />

      <Section title={t.flow} sub={t.flowSub} className="mt-0">
        <ol className="grid gap-3 lg:grid-cols-5">
          {t.flowItems.map((item, i) => (
            <FlowCard key={i} item={item} />
          ))}
        </ol>
        <p className="mt-5 max-w-3xl">{t.flowNote}</p>
      </Section>

      <Section title={t.each}>
        <div className="space-y-5">
          {PARTS.map((k) => {
            const m = LOCAL_MODELS[k]
            const text = t.models[k]
            const Icon = ICONS[k]
            const facts: [string, string][] = [[t.labels.where, m.runsOn], ...('sizeNote' in m ? [[t.labels.size, m.sizeNote] as [string, string]] : []), [t.labels.license, m.license]]
            return (
              <article key={k} className="card grid gap-6 p-5 sm:p-7 lg:grid-cols-[15rem_1fr]">
                <div>
                  <h3 className="flex items-center gap-3 text-2xl">
                    <Icon size={32} aria-hidden className="text-gold-deep" />
                    {text.part}
                  </h3>
                  <p className="mt-1">
                    <External href={m.url}>{m.name}</External>
                  </p>
                  <p>{m.role}</p>
                  <dl className="mt-3 space-y-1 text-[0.95rem]">
                    {facts.map(([a, b]) => (
                      <div key={a} className="flex gap-2">
                        <dt className="shrink-0 text-soft">{a}</dt>
                        <dd>{b}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-bold">{t.labels.how}</h4>
                    <p>{text.how}</p>
                  </div>
                  <div>
                    <h4 className="font-bold">{t.labels.use}</h4>
                    <p>{text.use}</p>
                  </div>
                  <Note tone="warn" icon={CircleAlert}>
                    <h4 className="font-bold">{t.labels.limit}</h4>
                    <p>{text.limit}</p>
                  </Note>
                </div>
              </article>
            )
          })}
        </div>
      </Section>

      <Section title={t.why}>
        <dl className="grid gap-6 md:grid-cols-3">
          {t.whyItems.map(([a, b]) => (
            <div key={a} className="border-l-4 border-gold pl-4">
              <dt className="text-lg font-bold">{a}</dt>
              <dd className="mt-1">{b}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title={t.stepsTitle}>
        <Table
          caption={t.stepsTitle}
          head={t.stepsHead}
          rows={STEPS.map((s, i) => [
            `${i + 1}. ${ko.steps[s.id].name}`,
            <span className="flex flex-wrap gap-x-5 gap-y-1">
              {s.parts.map((p) => {
                const Icon = ICONS[p]
                return (
                  <span key={p} className="inline-flex items-center gap-1.5">
                    <Icon size={20} aria-hidden className="text-gold-deep" />
                    {t.parts[p]}
                  </span>
                )
              })}
            </span>,
          ])}
        />
        <p className="mt-3 text-soft">{t.stepsNote}</p>
      </Section>

      <Section title={t.installed} sub={t.installedSub}>
        <Table caption={t.installed} head={t.installedHead} rows={t.installedRows.map((r) => r.map((c) => <span className="break-words">{fill(c)}</span>))} />
        <p className="mt-3 text-[0.95rem] text-soft">{t.folderNote}</p>
        <details className="card mt-4 px-5 py-2">
          <summary className="min-h-11 content-center font-semibold">{t.remove}</summary>
          <p className="pb-3">{t.removeDesc}</p>
        </details>
      </Section>

      <div className="mt-14 grid gap-5 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <ShieldCheck size={24} aria-hidden className="text-ok" />
            {t.privacy}
          </h2>
          <p className="mt-2">{t.privacyDesc}</p>
        </section>
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-xl">
            <Bot size={24} aria-hidden className="text-gold-deep" />
            {t.light}
          </h2>
          <p className="mt-2">{t.lightDesc}</p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <LinkButton to="/setup">{t.goSetup}</LinkButton>
        <LinkButton to="/practice/shadow" look="outline">
          {t.goPractice}
        </LinkButton>
      </div>
    </>
  )
}
