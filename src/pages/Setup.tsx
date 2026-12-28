import { useState } from 'react'
import { CircleAlert, CircleCheck, Download, LoaderCircle, PlugZap } from 'lucide-react'
import { useConnection } from '../ai/connection'
import { localProvider } from '../ai/providers/local'
import { AiError } from '../ai/providers/types'
import { useSpeaker } from '../ai/tts'
import { CheckRow, useChecklist } from '../components/Checklist'
import { ModelStates } from '../components/ConnectionBadge'
import { Button, CopyCommand, External, LinkButton, MoreLink, Note, PageHeader, Section } from '../components/ui'
import { LOCAL_MODELS } from '../config/models'
import { LOCAL_SERVER_ZIP } from '../config/site'
import { ko, type SetupItem } from '../i18n/ko'
import { isChromium } from '../lib/pcCheck'

const t = ko.setup
const fill = (s: string) => s.replaceAll('{chatModel}', LOCAL_MODELS.chat.id)

function ConnectCheck({ onOk }: { onOk: () => void }) {
  const { status, connect } = useConnection()
  return (
    <div className="space-y-4">
      {!isChromium(navigator.userAgent) && (
        <Note tone="warn" icon={CircleAlert}>
          {ko.connection.unsupported}
        </Note>
      )}
      <Button icon={PlugZap} disabled={status === 'checking'} onClick={() => void connect().then((ok) => ok && onOk())}>
        {t.check}
      </Button>
      {status === 'checking' && (
        <Note icon={LoaderCircle} live>
          {t.checking}
        </Note>
      )}
      {status === 'lost' && (
        <Note tone="stop" icon={CircleAlert} live>
          {ko.connection.lost}
        </Note>
      )}
      {status === 'connected' && <ModelStates />}
    </div>
  )
}

function FirstChat({ onOk }: { onOk: () => void }) {
  const { ready } = useConnection()
  const speaker = useSpeaker()
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'offline' | 'model-missing' | 'failed'>('idle')
  const [reply, setReply] = useState('')
  const run = async () => {
    setState('busy')
    setReply('')
    try {
      const text = await localProvider.chat([{ role: 'user', content: t.testPrompt }], { mode: 'roleplay', onToken: setReply })
      setReply(text)
      setState('ok')
      onOk()
      void speaker.play(text)
    } catch (e) {
      setState(e instanceof AiError && (e.code === 'offline' || e.code === 'model-missing') ? e.code : 'failed')
    }
  }
  return (
    <div className="space-y-4">
      <Button disabled={!ready.chat || state === 'busy'} onClick={run}>
        {t.test}
      </Button>
      {!ready.chat && <p className="text-soft">{t.testNeed}</p>}
      {state === 'busy' && !reply && (
        <Note icon={LoaderCircle} live>
          {t.testing}
        </Note>
      )}
      {reply && (
        <p className="en text-xl" lang="en">
          {reply}
        </p>
      )}
      {state === 'ok' && (
        <Note tone="ok" icon={CircleCheck} live>
          <p>{t.testOk}</p>
          <LinkButton to="/practice/talk" className="mt-3">
            {t.goTalk}
          </LinkButton>
        </Note>
      )}
      {(state === 'offline' || state === 'model-missing' || state === 'failed') && (
        <Note tone="stop" icon={CircleAlert} live>
          {state === 'offline' ? ko.connection.lost : state === 'model-missing' ? ko.connection.detail['model-not-pulled'] : ko.connection.detail['ollama-not-running']}
        </Note>
      )}
    </div>
  )
}

export function Setup() {
  const { done, toggle, failed } = useChecklist()
  const idOf = (i: SetupItem) => `setup-${i.id}`
  const count = t.items.filter((i) => done.has(idOf(i))).length
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.title} lead={t.lead}>
        <div className="mt-2">
          <MoreLink to="/how">{t.howLink}</MoreLink>
        </div>
        <section className="mt-4 border-l-4 border-gold pl-5">
          <h2 className="text-lg">{t.before}</h2>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {t.beforeItems.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
        <div className="mt-6">
          <p className="font-semibold" aria-live="polite">
            {t.progress(count, t.items.length)}
          </p>
          <div aria-hidden className="mt-2 flex gap-1">
            {t.items.map((i) => (
              <div key={i.id} className={`h-3 flex-1 rounded-full ${done.has(idOf(i)) ? 'bg-ok' : 'bg-line'}`} />
            ))}
          </div>
        </div>
      </PageHeader>
      {failed && (
        <Note tone="stop" icon={CircleAlert} live>
          {ko.common.checklistFailed}
        </Note>
      )}
      <ol className="space-y-5">
        {t.items.map((item, n) => (
          <li key={item.id} className="card space-y-5 p-5 sm:p-7">
            <h2 className="text-2xl">
              {n + 1}. {item.title}
            </h2>
            <ol className="list-decimal space-y-2 pl-6 text-lg">
              {item.steps.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ol>
            {item.download && (
              <a href={LOCAL_SERVER_ZIP} download className="inline-flex min-h-14 items-center gap-2 rounded-xl bg-gold-bright px-6 py-2 text-lg font-semibold hover:bg-[#e3aa18]">
                <Download size={22} aria-hidden />
                {t.download}
              </a>
            )}
            {item.connect && <ConnectCheck onOk={() => void toggle(idOf(item), true)} />}
            {item.test && <FirstChat onOk={() => void toggle(idOf(item), true)} />}
            {item.shot && <img src={item.shot.src} alt={item.shot.alt} loading="lazy" className="w-full rounded-xl border border-line" />}
            <p>
              <b>{t.verify}</b>
              <br />
              {item.verify}
            </p>
            <details className="rounded-xl border border-line px-4 py-2">
              <summary className="min-h-11 content-center font-semibold">{t.trouble}</summary>
              <dl className="space-y-3 py-2">
                {item.trouble.map(([problem, fix]) => (
                  <div key={problem}>
                    <dt className="font-semibold">{problem}</dt>
                    <dd>{fix}</dd>
                  </div>
                ))}
              </dl>
            </details>
            <div className="border-t border-line pt-3">
              <CheckRow id={idOf(item)} text={t.done} done={done.has(idOf(item))} toggle={toggle} />
            </div>
          </li>
        ))}
      </ol>
      <Section title={t.next}>
        <p className="text-lg">{t.nextDesc}</p>
      </Section>
      <details className="card mt-10 px-5 py-3 sm:px-7">
        <summary className="min-h-11 content-center text-lg font-bold">{t.manual}</summary>
        <p className="mt-1">{t.manualDesc}</p>
        <ol className="divide-y divide-line">
          {t.manualItems.map((m) => (
            <li key={m.title} className="space-y-3 py-5">
              <h3 className="text-lg">{m.title}</h3>
              <p>{m.body}</p>
              {m.link && (
                <External href={m.link.url} button>
                  {m.link.label}
                </External>
              )}
              {m.command && <CopyCommand command={fill(m.command)} />}
            </li>
          ))}
        </ol>
      </details>
    </div>
  )
}
