import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Eye, EyeOff, RotateCcw } from 'lucide-react'
import { useSpeaker } from '../../ai/tts'
import { AttemptPanel, MyRecording, useAttempt } from '../../components/Attempt'
import { FeedbackCard } from '../../components/FeedbackCard'
import { MetricChips } from '../../components/MetricChips'
import { PracticeShell, SaveButton } from '../../components/PracticeShell'
import { Button, Empty, LinkButton, MoreLink, Note, Section } from '../../components/ui'
import { db, saveSession } from '../../db'
import type { PracticeSession } from '../../db/types'
import { ko } from '../../i18n/ko'

const t = ko.practice.again

function Retry({ first }: { first: PracticeSession }) {
  const speaker = useSpeaker()
  const attempt = useAttempt()
  const [revealed, setRevealed] = useState(false)
  const { value, reset } = attempt
  useEffect(() => {
    if (!value) setRevealed(false)
  }, [value])
  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-7">
        <p className="text-soft">{t.topic}</p>
        <h2 className="mt-1 text-2xl leading-relaxed">{first.title}</h2>
        {!value && (
          <div className="mt-4">
            <Note icon={EyeOff}>{t.covered}</Note>
          </div>
        )}
        <div className="mt-2">
          <MoreLink to="/practice/again">{t.change}</MoreLink>
        </div>
      </section>
      <AttemptPanel attempt={attempt} speaker={speaker} />
      {value && (
        <>
          <section className="grid gap-4 md:grid-cols-2">
            {[
              { title: t.first, text: first.transcript, metrics: first.metrics },
              { title: t.second, text: value.transcript, metrics: value.metrics },
            ].map((s) => (
              <div key={s.title} className="card space-y-3 p-5">
                <h3 className="text-lg">{s.title}</h3>
                <p className="en text-lg whitespace-pre-line" lang="en">
                  {s.text}
                </p>
                {s.metrics && <MetricChips metrics={s.metrics} />}
              </div>
            ))}
          </section>
          <section>
            <h3 className="text-lg">{t.look}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              {t.lookItems.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="mt-3 text-[0.95rem] text-soft">{ko.transcript.notice}</p>
          </section>
          <div className="flex flex-wrap items-start gap-3">
            <SaveButton
              onSave={() =>
                saveSession(
                  { kind: 'again', title: first.title, transcript: value.transcript, metrics: value.metrics, firstSessionId: first.id },
                  value.recording ? [value.recording.blob] : [],
                )
              }
            />
            {value.recording && <MyRecording speaker={speaker} blob={value.recording.blob} />}
            <Button look="outline" icon={RotateCcw} onClick={reset}>
              {ko.recorder.redo}
            </Button>
          </div>
          {!first.feedback ? (
            <p className="text-soft">{t.noFeedback}</p>
          ) : revealed ? (
            <FeedbackCard feedback={first.feedback} speaker={speaker} />
          ) : (
            <Button look="outline" icon={Eye} onClick={() => setRevealed(true)}>
              {t.reveal}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

export function Again() {
  const [params] = useSearchParams()
  const id = params.get('session')
  const list = useLiveQuery(async () => (await db.sessions.orderBy('createdAt').reverse().toArray()).filter((s) => s.kind === 'make' || s.kind === 'talk'), [])
  if (!list) return <PracticeShell step="again">{null}</PracticeShell>
  const first = list.find((s) => s.id === id)
  return (
    <PracticeShell step="again">
      {first ? (
        <Retry key={first.id} first={first} />
      ) : list.length === 0 ? (
        <Empty title={t.empty} desc={t.emptyDesc}>
          <LinkButton to="/practice/make">{t.emptyCta}</LinkButton>
        </Empty>
      ) : (
        <Section title={t.choose} className="mt-0">
          <ul className="card divide-y divide-line">
            {list.slice(0, 12).map((s) => (
              <li key={s.id}>
                <Link to={`/practice/again?session=${s.id}`} className="block px-5 py-3 hover:bg-gold-pale">
                  <span className="block font-semibold">{s.title}</span>
                  <span className="text-[0.95rem] text-soft">
                    {ko.kinds[s.kind]} · {new Date(s.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </PracticeShell>
  )
}
