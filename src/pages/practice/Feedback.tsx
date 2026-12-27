import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { CircleAlert, CircleCheck, LoaderCircle, Repeat2, RotateCcw } from 'lucide-react'
import { createFeedback } from '../../ai/chat'
import { useConnection } from '../../ai/connection'
import { useSpeaker } from '../../ai/tts'
import { FeedbackCard } from '../../components/FeedbackCard'
import { MetricChips } from '../../components/MetricChips'
import { PracticeShell } from '../../components/PracticeShell'
import { Button, Choice, Empty, LinkButton, Note, Section } from '../../components/ui'
import { db } from '../../db'
import type { Meaning, PracticeSession } from '../../db/types'
import { ko } from '../../i18n/ko'

const t = ko.practice.feedback
const MEANINGS: Meaning[] = ['yes', 'mostly', 'not-yet']

function SessionFeedbackView({ session, auto }: { session: PracticeSession; auto: boolean }) {
  const { ready } = useConnection()
  const speaker = useSpeaker()
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle')
  const generate = async () => {
    setState('loading')
    try {
      setState((await createFeedback(session)) ? 'idle' : 'failed')
    } catch {
      setState('failed')
    }
  }
  const shouldStart = auto && !session.feedback && ready.chat && state === 'idle'
  useEffect(() => {
    if (shouldStart) void generate()
    // 화면에 처음 들어왔을 때 한 번만 자동으로 시작한다.
  }, [shouldStart])

  return (
    <div className="space-y-6">
      <div>
        <p className="text-soft">{ko.kinds[session.kind]}</p>
        <h2 className="text-xl">{session.title}</h2>
        {session.metrics && (
          <div className="mt-3">
            <MetricChips metrics={session.metrics} />
          </div>
        )}
      </div>
      {session.feedback ? (
        <>
          <Note tone="ok" icon={CircleCheck}>
            {t.savedCards}
          </Note>
          <FeedbackCard feedback={session.feedback} speaker={speaker} />
          <p>
            {t.meaningAi}: <b>{t.meaning[session.feedback.meaningConveyed]}</b>
          </p>
        </>
      ) : state === 'loading' ? (
        <Note icon={LoaderCircle} live>
          {t.loading}
        </Note>
      ) : state === 'failed' ? (
        <Note tone="stop" icon={CircleAlert} live>
          <p>{t.failed}</p>
          <Button look="outline" icon={RotateCcw} className="mt-3" onClick={() => void generate()}>
            {t.retry}
          </Button>
        </Note>
      ) : ready.chat ? (
        <Button onClick={() => void generate()}>{t.make}</Button>
      ) : (
        <Note icon={CircleAlert}>{t.needLocal}</Note>
      )}
      <div className="card p-5">
        <Choice<Meaning | ''>
          label={t.meaningSelf}
          help={t.meaningSelfSub}
          value={session.meaningSelf ?? ''}
          onChange={(v) => v && void db.sessions.update(session.id, { meaningSelf: v })}
          options={MEANINGS.map((m) => ({ value: m, label: t.meaning[m] }))}
        />
      </div>
      <LinkButton to={`/practice/again?session=${session.id}`} icon={Repeat2}>
        {t.go}
      </LinkButton>
    </div>
  )
}

export function FeedbackPage() {
  const [params] = useSearchParams()
  const id = params.get('session')
  const past = useLiveQuery(async () => (await db.sessions.orderBy('createdAt').reverse().toArray()).filter((s) => s.kind === 'talk' || s.feedback), [])
  const session = useLiveQuery(async () => (id ? ((await db.sessions.get(id)) ?? null) : null), [id])
  if (past === undefined || session === undefined) return <PracticeShell step="feedback">{null}</PracticeShell>
  const others = past.filter((s) => s.id !== session?.id).slice(0, 10)
  return (
    <PracticeShell step="feedback">
      {session ? (
        <SessionFeedbackView key={session.id} session={session} auto={params.get('generate') === '1'} />
      ) : (
        past.length === 0 && (
          <Empty title={t.empty} desc={t.emptyDesc}>
            <LinkButton to="/practice/talk">{t.emptyCta}</LinkButton>
            <LinkButton to="/practice/make" look="outline">
              {t.emptyMake}
            </LinkButton>
          </Empty>
        )
      )}
      {others.length > 0 && (
        <Section title={t.list}>
          <ul className="card divide-y divide-line">
            {others.map((s) => (
              <li key={s.id}>
                <Link to={`/practice/feedback?session=${s.id}`} className="flex min-h-13 flex-wrap items-center justify-between gap-2 px-5 py-2 hover:bg-gold-pale">
                  <span className="font-semibold">{s.title}</span>
                  <span className="text-[0.95rem] text-soft">{new Date(s.createdAt).toLocaleDateString('ko-KR')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </PracticeShell>
  )
}
