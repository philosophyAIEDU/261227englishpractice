import { useEffect, useState } from 'react'
import { Check, CircleAlert, CircleCheck, CircleX, Mic } from 'lucide-react'
import { Button, Choice, LinkButton, MoreLink, PageHeader, Section, Table } from '../components/ui'
import { ko } from '../i18n/ko'
import { isChromium, isMobile, judgeLightMode, judgeLocalMode, type GpuChoice, type MicState, type Verdict } from '../lib/pcCheck'

const t = ko.guide
const lights = {
  green: { icon: CircleCheck, className: 'border-ok bg-ok-pale', iconClass: 'text-ok' },
  yellow: { icon: CircleAlert, className: 'border-warn bg-warn-pale', iconClass: 'text-warn' },
  red: { icon: CircleX, className: 'border-stop bg-stop-pale', iconClass: 'text-stop' },
}

function VerdictCard({ name, verdict }: { name: string; verdict: Verdict }) {
  const look = lights[verdict.light]
  return (
    <div className={`rounded-xl border p-5 ${look.className}`}>
      <h3 className="flex items-center gap-2 text-lg">
        <look.icon size={26} aria-hidden className={look.iconClass} />
        {name}: {t.light3[verdict.light]}
      </h3>
      <p className="mt-1">{t.reason[verdict.reason]}</p>
    </div>
  )
}

function PcCheck() {
  const [webgpu, setWebgpu] = useState<boolean | null>(null)
  const [mic, setMic] = useState<MicState>(() => ('mediaDevices' in navigator ? 'prompt' : 'unsupported'))
  const [gpu, setGpu] = useState<GpuChoice>('unknown')
  useEffect(() => {
    let live = true
    const adapter = navigator.gpu?.requestAdapter() ?? Promise.resolve(null)
    adapter.then((a) => live && setWebgpu(!!a)).catch(() => live && setWebgpu(false))
    navigator.permissions
      ?.query({ name: 'microphone' as PermissionName })
      .then((p) => live && setMic((m) => (m === 'unsupported' ? m : p.state)))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  const testMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
      setMic('granted')
    } catch (e) {
      setMic(e instanceof DOMException && e.name === 'NotFoundError' ? 'unsupported' : 'denied')
    }
  }
  const memoryGB = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null
  const ua = navigator.userAgent
  const facts = { webgpu: webgpu ?? false, mic, memoryGB, mobile: isMobile(ua), chromium: isChromium(ua), gpu }
  const rows: [string, string][] = [
    [t.facts.webgpu, webgpu === null ? t.facts.checking : webgpu ? t.facts.yes : t.facts.no],
    [t.facts.mic, t.mic[mic]],
    [t.facts.memory, memoryGB === null ? t.facts.memoryUnknown : t.facts.memoryAbout(memoryGB)],
  ]
  return (
    <div className="card space-y-6 p-5 sm:p-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[0.95rem] text-soft">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      {mic === 'prompt' && (
        <Button look="outline" icon={Mic} onClick={testMic}>
          {t.mic.button}
        </Button>
      )}
      <Choice label={t.gpuLabel} help={t.gpuHelp} value={gpu} onChange={setGpu} options={(Object.keys(t.gpu) as GpuChoice[]).map((value) => ({ value, label: t.gpu[value] }))} />
      <div aria-live="polite" className="grid gap-4 md:grid-cols-2">
        <VerdictCard name={t.light.name} verdict={judgeLightMode(facts)} />
        <VerdictCard name={t.local.name} verdict={judgeLocalMode(facts)} />
      </div>
    </div>
  )
}

export function Guide() {
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} />
      <Section title={t.modes} className="mt-0">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { ...t.light, to: '/practice/shadow', look: 'primary' as const },
            { ...t.local, to: '/setup', look: 'outline' as const },
          ].map((m) => (
            <div key={m.name} className="card flex flex-col p-6">
              <h3 className="text-xl">{m.name}</h3>
              <p className="mt-1">{m.desc}</p>
              <ul className="my-4 space-y-1.5">
                {m.can.map((c) => (
                  <li key={c} className="flex gap-2">
                    <Check size={20} aria-hidden className="mt-1 shrink-0 text-ok" />
                    {c}
                  </li>
                ))}
              </ul>
              <LinkButton to={m.to} look={m.look} className="mt-auto self-start">
                {m.cta}
              </LinkButton>
            </div>
          ))}
        </div>
      </Section>
      <p className="mt-5">
        {ko.how.guideDesc} <MoreLink to="/how">{ko.how.title}</MoreLink>
      </p>
      <Section title={t.check} sub={t.checkSub}>
        <PcCheck />
      </Section>
      <Section title={t.specs}>
        <Table caption={t.specs} head={t.specHead} rows={t.specRows} />
      </Section>
    </>
  )
}
