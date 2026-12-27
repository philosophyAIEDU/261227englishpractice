import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CircleAlert, RotateCcw } from 'lucide-react'
import { useSpeaker } from '../../ai/tts'
import { AttemptPanel, MyRecording, useAttempt, type AttemptValue } from '../../components/Attempt'
import { MetricChips } from '../../components/MetricChips'
import { SaveButton } from '../../components/PracticeShell'
import { Button, Choice, Confirm, Note, Section, Table } from '../../components/ui'
import { baselineTopics } from '../../content'
import { db, saveSession } from '../../db'
import type { PracticeSession } from '../../db/types'
import { ko } from '../../i18n/ko'

const t = ko.records.compare
const m = ko.practice.metrics

function TopicRecorder({ kind, title, prompt }: { kind: 'baseline' | 'checkpoint'; title: string; prompt: string }) {
  const save = async (v: AttemptValue) => {
    await saveSession({ kind, title, transcript: v.transcript, metrics: v.metrics }, v.recording ? [v.recording.blob] : [])
    // 저장하면 결과가 화면 위쪽에 나타나므로 그쪽으로 데려간다.
    window.scrollTo({ top: 0 })
  }
  const speaker = useSpeaker()
  const attempt = useAttempt()
  const { value, reset } = attempt
  return (
    <div className="card space-y-5 p-5 sm:p-7">
      <div>
        <h3 className="text-xl">{title}</h3>
        <p className="mt-1">{prompt}</p>
      </div>
      <AttemptPanel attempt={attempt} speaker={speaker} />
      {value && (
        <>
          <p className="en text-lg" lang="en">
            {value.transcript}
          </p>
          <MetricChips metrics={value.metrics} />
          <div className="flex flex-wrap items-start gap-3">
            <SaveButton onSave={() => save(value)} />
            {value.recording && <MyRecording speaker={speaker} blob={value.recording.blob} />}
            <Button look="outline" icon={RotateCcw} onClick={reset}>
              {ko.recorder.redo}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function Side({ label, session }: { label: string; session: PracticeSession }) {
  const speaker = useSpeaker()
  const rec = useLiveQuery(async () => (await db.recordings.where('sessionId').equals(session.id).first()) ?? null, [session.id])
  return (
    <div className="card space-y-3 p-5">
      <p className="text-soft">
        {label} · {new Date(session.createdAt).toLocaleDateString('ko-KR')}
      </p>
      <h3 className="text-lg">{session.title}</h3>
      {rec ? <MyRecording speaker={speaker} blob={rec.blob} /> : <p className="text-soft">{t.noAudio}</p>}
      <p className="en" lang="en">
        {session.transcript}
      </p>
    </div>
  )
}

export function Compare() {
  const all = useLiveQuery(() => db.sessions.where('kind').anyOf('baseline', 'checkpoint').sortBy('createdAt'), [])
  const [topicId, setTopicId] = useState<string | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  if (!all) return null
  const baseline = all.find((s) => s.kind === 'baseline')
  const later = all.filter((s) => s.kind === 'checkpoint').reverse()
  const usedTitles = new Set(later.map((s) => s.title))
  const topics = baselineTopics.checkpoints
  const topic = topics.find((x) => x.id === topicId) ?? topics.find((x) => !usedTitles.has(x.titleKo)) ?? topics[0]!
  const target = later.find((s) => s.id === pick) ?? later[0]
  const cell = (s: PracticeSession, f: (x: NonNullable<PracticeSession['metrics']>) => string | null) => (s.metrics && f(s.metrics)) ?? t.noMetric
  const removeBaseline = async () => {
    if (!baseline) return
    await db.transaction('rw', db.sessions, db.recordings, async () => {
      await db.recordings.where('sessionId').equals(baseline.id).delete()
      await db.sessions.delete(baseline.id)
    })
    setAsking(false)
  }
  return (
    <>
      <p className="max-w-2xl text-lg">{t.lead}</p>
      <div className="mt-4">
        <Note icon={CircleAlert}>{t.disclaimer}</Note>
      </div>
      {!baseline ? (
        <Section title={t.step1}>
          <TopicRecorder kind="baseline" title={baselineTopics.baseline.titleKo} prompt={baselineTopics.baseline.promptKo} />
        </Section>
      ) : (
        <>
          {!target && (
            <Section title={t.saved} sub={t.savedNote}>
              <Side label={t.first} session={baseline} />
            </Section>
          )}
          {target && (
            <Section title={t.side}>
              <div className="space-y-5">
                {later.length > 1 && (
                  <Choice label={t.pick} value={target.id} onChange={setPick} options={later.slice(0, 6).map((s) => ({ value: s.id, label: `${s.title} (${new Date(s.createdAt).toLocaleDateString('ko-KR')})` }))} />
                )}
                <div className="grid gap-4 md:grid-cols-2">
                  <Side label={t.first} session={baseline} />
                  <Side key={target.id} label={t.today} session={target} />
                </div>
                <Table
                  caption={t.side}
                  head={[ko.records.metric, t.first, t.today]}
                  rows={[
                    [m.words, cell(baseline, (x) => `${x.words}${m.count}`), cell(target, (x) => `${x.words}${m.count}`)],
                    [m.pauses, cell(baseline, (x) => `${x.pauseCount}${m.times}`), cell(target, (x) => `${x.pauseCount}${m.times}`)],
                    [m.wpm, cell(baseline, (x) => (x.wpm === null ? null : `${x.wpm}${m.count}`)), cell(target, (x) => (x.wpm === null ? null : `${x.wpm}${m.count}`))],
                  ]}
                />
                <p className="text-soft">{t.note}</p>
              </div>
            </Section>
          )}
          <Section title={t.step2} sub={t.chooseNote}>
            <div className="space-y-5">
              <Choice label={t.choose} value={topic.id} onChange={setTopicId} options={topics.map((x) => ({ value: x.id, label: usedTitles.has(x.titleKo) ? `${x.titleKo} (${t.used})` : x.titleKo }))} />
              <TopicRecorder key={topic.id} kind="checkpoint" title={topic.titleKo} prompt={topic.promptKo} />
            </div>
          </Section>
          <div className="mt-10">
            <Button look="quiet" onClick={() => setAsking(true)}>
              {t.redo}
            </Button>
          </div>
          <Confirm open={asking} title={t.redo} desc={t.redoConfirm} yes={t.redo} onYes={() => void removeBaseline()} onClose={() => setAsking(false)} />
        </>
      )}
    </>
  )
}
