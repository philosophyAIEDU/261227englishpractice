import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Mic } from 'lucide-react'
import { useConnection } from '../ai/connection'
import { iconByName } from '../components/icons'
import { SpeakAgainDemo } from '../components/SpeakAgainDemo'
import { StepMap } from '../components/StepMap'
import { Choice, LinkButton, Section, Table } from '../components/ui'
import { STEPS } from '../config/steps'
import { ko } from '../i18n/ko'

const t = ko.home

function Routine() {
  const { status } = useConnection()
  const [picked, setPicked] = useState<'light' | 'local' | null>(null)
  const mode = picked ?? (status === 'connected' ? 'local' : 'light')
  return (
    <div className="card p-5 sm:p-6">
      <Choice
        label={t.routineMode}
        value={mode}
        onChange={setPicked}
        options={[
          { value: 'light', label: t.routineLight },
          { value: 'local', label: t.routineLocal },
        ]}
      />
      {/* 칸의 너비가 곧 시간이라 10분이 어떻게 나뉘는지 바로 보인다. */}
      <div aria-hidden className="mt-6 flex h-4 gap-0.5 overflow-hidden rounded-full">
        {t.routines[mode].map((r, i) => (
          <div key={i} style={{ flexGrow: r.min }} className={i === 4 ? 'bg-navy' : i % 2 ? 'bg-gold' : 'bg-gold-bright'} />
        ))}
      </div>
      <ol className="mt-3 divide-y divide-line">
        {t.routines[mode].map((r) => (
          <li key={r.to}>
            <Link to={r.to} className="flex min-h-13 items-center gap-4 rounded-lg py-2 hover:bg-gold-pale">
              <span className="w-12 shrink-0 text-lg font-bold tabular-nums">
                {r.min}
                {ko.common.min}
              </span>
              <span className="flex-1">{r.text}</span>
              <ChevronRight size={20} aria-hidden className="shrink-0 text-gold-deep" />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function Home() {
  useEffect(() => {
    document.title = ko.fullName
  }, [])
  return (
    <>
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="text-4xl leading-tight sm:text-5xl">
            <span className="block text-gold-deep">AI라는 날개</span>
            <span className="mt-2 block text-2xl sm:text-3xl">영어 실력 향상 프로젝트</span>
          </h1>
          <p className="mt-6 max-w-lg text-xl leading-relaxed">{t.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton to="/practice/shadow" icon={Mic}>
              {t.start}
            </LinkButton>
            <LinkButton to="/guide" look="outline">
              {t.howTo}
            </LinkButton>
          </div>
        </div>
        <SpeakAgainDemo />
      </section>

      <Section title={t.who} sub={t.whoSub}>
        <ul className="grid gap-4 md:grid-cols-3">
          {t.paths.map((p) => {
            const Icon = iconByName(p.icon)
            return (
              <li key={p.to} className="flex">
                <Link to={p.to} className="card flex w-full flex-col p-6 hover:border-gold hover:bg-gold-pale">
                  <Icon size={34} aria-hidden className="text-gold-deep" />
                  <span className="mt-3 text-xl leading-snug font-bold">{p.title}</span>
                  <span className="mt-2 mb-4 block">{p.desc}</span>
                  <span className="mt-auto inline-flex items-center gap-1 font-semibold text-gold-deep underline underline-offset-4">
                    {p.cta}
                    <ChevronRight size={18} aria-hidden />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title={t.map} sub={t.mapSub} id="map">
        <StepMap />
      </Section>

      <Section title={t.routine} sub={t.routineSub} id="routine">
        <Routine />
      </Section>

      <Section title={t.table}>
        <Table
          caption={t.table}
          head={t.tableHead}
          rows={[
            ...STEPS.map((s) => [
              <Link to={s.to} className="underline underline-offset-4">
                {ko.steps[s.id].name}
              </Link>,
              ko.steps[s.id].short,
              ko.steps[s.id].needs,
              `${s.minutes}${ko.common.min}`,
            ]),
            [
              <Link to="/records/cards" className="underline underline-offset-4">
                {t.cards.name}
              </Link>,
              t.cards.short,
              t.cards.needs,
              `${t.cards.minutes}${ko.common.min}`,
            ],
          ]}
        />
      </Section>
    </>
  )
}
