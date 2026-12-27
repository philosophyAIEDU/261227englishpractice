import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { ClipboardCheck, Lightbulb, Lock, Repeat2, RotateCcw } from 'lucide-react'
import { useConnection } from '../../ai/connection'
import { useSpeaker } from '../../ai/tts'
import { AttemptPanel, MyRecording, useAttempt } from '../../components/Attempt'
import { ItemPager } from '../../components/ItemPager'
import { MetricChips } from '../../components/MetricChips'
import { LevelPicker, PracticeShell, SaveButton } from '../../components/PracticeShell'
import { Button, MoreLink } from '../../components/ui'
import { CHALLENGE_SECONDS } from '../../config/site'
import { challenges, type Challenge } from '../../content'
import { saveSession } from '../../db'
import { ko } from '../../i18n/ko'
import { usePrefs } from '../../lib/prefs'
import { containsExpression } from '../../lib/textDiff'

const t = ko.practice.make

export function Hints({ hints, max }: { hints: Challenge['hints']; max: number }) {
  const [opened, setOpened] = useState(0)
  const bodies = [hints.keywords.join(' · '), hints.starter, hints.example]
  return (
    <section className="card space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-lg">
        <Lightbulb size={20} aria-hidden className="text-gold-deep" />
        {t.hintTitle}
      </h2>
      <p className="text-soft">{max === 0 ? t.none : t.hintNote}</p>
      {bodies.slice(0, max).map((b, i) =>
        i < opened ? (
          <div key={i} className="border-l-4 border-gold pl-4">
            <p className="text-[0.95rem] text-soft">{t.open[i]}</p>
            <p className="en text-lg" lang="en">
              {b}
            </p>
          </div>
        ) : (
          i === opened && (
            <Button key={i} look="outline" icon={Lock} onClick={() => setOpened(i + 1)}>
              {t.open[i]}
            </Button>
          )
        ),
      )}
    </section>
  )
}

export function Make() {
  const { level, maxHint } = usePrefs()
  const { ready } = useConnection()
  const navigate = useNavigate()
  const speaker = useSpeaker()
  const attempt = useAttempt()
  const list = useMemo(() => challenges.filter((c) => c.level === level), [level])
  const [position, setPosition] = useState(0)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [checks, setChecks] = useState<number[]>([])
  const index = position % list.length
  const item = list[index]!
  const { value, reset } = attempt

  useEffect(() => {
    reset()
    setSavedId(null)
    setChecks([])
  }, [item.id, reset])

  const save = async () => {
    if (savedId || !value) return savedId
    const id = await saveSession(
      { kind: 'make', title: item.situationKo, reference: `${item.situationKo} (Target expression: ${item.expression})`, transcript: value.transcript, metrics: value.metrics },
      value.recording ? [value.recording.blob] : [],
    )
    setSavedId(id)
    return id
  }
  const [failed, setFailed] = useState(false)
  const askAi = async () => {
    try {
      const id = await save()
      if (id) void navigate(`/practice/feedback?session=${id}&generate=1`)
    } catch {
      setFailed(true)
    }
  }

  return (
    <PracticeShell step="make">
      <LevelPicker />
      <section className="card space-y-5 p-5 sm:p-7">
        <ItemPager index={index} total={list.length} onMove={setPosition} />
        <p className="text-center text-2xl leading-relaxed font-semibold">{item.situationKo}</p>
        <div className="rounded-xl bg-navy-pale px-5 py-4 text-center">
          <p className="text-[0.95rem]">
            {t.expression}. {t.expressionNote}
          </p>
          <p className="en mt-1 text-xl font-semibold" lang="en">
            {item.expression}
          </p>
        </div>
      </section>
      <AttemptPanel key={item.id} attempt={attempt} speaker={speaker} maxSec={CHALLENGE_SECONDS} />
      {!value && <Hints key={`h-${item.id}`} hints={item.hints} max={maxHint} />}
      {value && (
        <section className="card space-y-5 p-5 sm:p-7">
          <h2 className="text-xl">{ko.transcript.title}</h2>
          <p className="en text-xl leading-relaxed" lang="en">
            {value.transcript}
          </p>
          <MetricChips metrics={value.metrics} />
          <p className="text-[0.95rem] text-soft">{ko.transcript.notice}</p>
          <fieldset>
            <legend className="font-semibold">{t.check}</legend>
            {t.checks.map((c, i) => {
              // 첫 항목은 받아쓰기에서 찾을 수 있으면 미리 체크해 둔다.
              const auto = i === 0 && containsExpression(value.transcript, item.expression)
              return (
                <label key={c} className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-5 accent-gold-deep"
                    checked={auto || checks.includes(i)}
                    onChange={(e) => setChecks(e.target.checked ? [...checks, i] : checks.filter((x) => x !== i))}
                  />
                  {c}
                </label>
              )
            })}
          </fieldset>
          <div className="flex flex-wrap gap-3">
            {value.recording && <MyRecording speaker={speaker} blob={value.recording.blob} />}
            <Button
              look="outline"
              icon={RotateCcw}
              onClick={() => {
                reset()
                setSavedId(null)
                setChecks([])
              }}
            >
              {ko.recorder.redo}
            </Button>
          </div>
          <div className="flex flex-wrap items-start gap-3 border-t border-line pt-5">
            {ready.chat && (
              <Button icon={ClipboardCheck} onClick={() => void askAi()}>
                {t.askAi}
              </Button>
            )}
            <SaveButton onSave={save} look={ready.chat ? 'outline' : 'primary'} />
            {savedId && (
              <Button look="outline" icon={Repeat2} onClick={() => void navigate(`/practice/again?session=${savedId}`)}>
                {t.goAgain}
              </Button>
            )}
          </div>
          {failed && (
            <p role="alert" className="text-stop">
              {ko.common.saveFailed}
            </p>
          )}
          {!ready.chat && (
            <p className="text-soft">
              {t.noAi} <MoreLink to="/setup">{ko.connection.setup}</MoreLink>
            </p>
          )}
        </section>
      )}
    </PracticeShell>
  )
}
