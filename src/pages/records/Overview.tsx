import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Trash2 } from 'lucide-react'
import { useSpeaker } from '../../ai/tts'
import { MyRecording } from '../../components/Attempt'
import { GrowthChart } from '../../components/GrowthChart'
import { MetricChips } from '../../components/MetricChips'
import { Button, Choice, Confirm, Empty, LinkButton, MoreLink, Section } from '../../components/ui'
import { db } from '../../db'
import type { PracticeSession } from '../../db/types'
import { ko } from '../../i18n/ko'
import { frequentMistakes, growthSeries, METRIC_KEYS, type MetricKey } from '../../lib/growth'
import { isDue } from '../../lib/spacedRepetition'

const t = ko.records
const PAGE = 8

function SessionRow({ session }: { session: PracticeSession }) {
  const speaker = useSpeaker()
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const recordings = useLiveQuery(async () => (open ? db.recordings.where('sessionId').equals(session.id).toArray() : []), [open, session.id]) ?? []
  const remove = () =>
    db.transaction('rw', db.sessions, db.recordings, db.mistakes, async () => {
      await db.sessions.delete(session.id)
      await db.recordings.where('sessionId').equals(session.id).delete()
      await db.mistakes.filter((m) => m.sessionId === session.id).delete()
    })
  const meaning = ko.practice.feedback.meaning
  return (
    <li>
      <details onToggle={(e) => setOpen(e.currentTarget.open)} className="px-5 py-1">
        <summary className="min-h-13 content-center">
          <b>{ko.kinds[session.kind]}</b> <span>{session.title}</span> <span className="text-[0.95rem] text-soft">{new Date(session.createdAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })}</span>
        </summary>
        <div className="space-y-4 pt-1 pb-5">
          {session.transcript && (
            <p className="en text-lg whitespace-pre-line" lang="en">
              {session.transcript}
            </p>
          )}
          {session.metrics && <MetricChips metrics={session.metrics} />}
          {(session.meaningSelf || session.meaningAi) && (
            <p>
              {t.meaning} · {t.meaningBoth(session.meaningSelf ? meaning[session.meaningSelf] : '-', session.meaningAi ? meaning[session.meaningAi] : '-')}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {recordings.map((r) => (
              <MyRecording key={r.id} speaker={speaker} blob={r.blob} />
            ))}
            {session.feedback && (
              <LinkButton to={`/practice/feedback?session=${session.id}`} look="outline">
                {ko.steps.feedback.name}
              </LinkButton>
            )}
            <Button look="quiet" icon={Trash2} onClick={() => setAsking(true)}>
              {t.remove}
            </Button>
          </div>
        </div>
      </details>
      <Confirm open={asking} title={t.removeConfirm} yes={t.remove} onYes={() => void remove()} onClose={() => setAsking(false)} />
    </li>
  )
}

export function Overview() {
  const sessions = useLiveQuery(() => db.sessions.orderBy('createdAt').reverse().toArray(), [])
  const cards = useLiveQuery(() => db.cards.toArray(), [])
  const mistakes = useLiveQuery(() => db.mistakes.toArray(), [])
  const [metric, setMetric] = useState<MetricKey>('words')
  const [limit, setLimit] = useState(PAGE)
  if (!sessions || !cards || !mistakes) return null
  const now = Date.now()
  const due = cards.filter((c) => isDue(c, now)).length
  if (sessions.length === 0 && cards.length === 0)
    return (
      <Empty title={t.empty} desc={t.emptyDesc}>
        <LinkButton to="/practice/shadow">{t.emptyCta}</LinkButton>
        <LinkButton to="/records/compare" look="outline">
          {t.compare.step1}
        </LinkButton>
      </Empty>
    )
  const points = growthSeries(sessions, metric)
  const groups = frequentMistakes(mistakes)
  return (
    <>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <p className="text-xl font-bold">{due ? t.due(due) : t.dueNone}</p>
        {due > 0 && <LinkButton to="/records/cards">{t.dueGo}</LinkButton>}
        <dl className="flex gap-8">
          {[
            [t.sessions, sessions.length],
            [t.newExpr, sessions.reduce((n, s) => n + (s.usedExpressions?.length ?? 0), 0)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[0.95rem] text-soft">{k}</dt>
              <dd className="text-2xl font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Section title={t.growth} sub={t.growthNote}>
        <div className="card space-y-5 p-5 sm:p-6">
          <Choice label={t.metric} value={metric} onChange={setMetric} options={METRIC_KEYS.map((value) => ({ value, label: t.metricNames[value] }))} />
          <p className="text-soft">{t.metricNotes[metric]}</p>
          {points.length >= 2 ? <GrowthChart key={metric} points={points} name={t.metricNames[metric]} /> : <p className="rounded-xl bg-gold-pale px-4 py-3">{t.growthEmpty}</p>}
          <MoreLink to="/tips/reading-growth">{t.growthTip}</MoreLink>
        </div>
      </Section>
      <Section title={t.mistakes}>
        {groups.length === 0 ? (
          <p className="text-soft">{t.mistakesEmpty}</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {groups.map((g) => (
              <li key={g.type} className="card p-5">
                <h3 className="flex justify-between text-lg">
                  {ko.practice.feedback.types[g.type]} <span className="tabular-nums">{t.mistakesCount(g.count)}</span>
                </h3>
                <ul className="mt-2 divide-y divide-line">
                  {g.examples.map((m) => (
                    <li key={m.id} className="py-3 last:pb-0">
                      <span className="en block" lang="en">
                        {m.original} → <b>{m.better}</b>
                      </span>
                      <span className="text-[0.95rem] text-soft">{m.reasonKo}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title={t.recent}>
        <ul className="card divide-y divide-line">
          {sessions.slice(0, limit).map((s) => (
            <SessionRow key={s.id} session={s} />
          ))}
        </ul>
        {sessions.length > limit && (
          <Button look="outline" className="mt-4" onClick={() => setLimit(limit + 20)}>
            {t.more}
          </Button>
        )}
      </Section>
    </>
  )
}
