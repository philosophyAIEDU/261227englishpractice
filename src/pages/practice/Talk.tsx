import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { CircleAlert, Eye, EyeOff, Flag, LoaderCircle, Lock, RotateCcw, Undo2, Volume2 } from 'lucide-react'
import { useConnection } from '../../ai/connection'
import { localProvider } from '../../ai/providers/local'
import { AiError, type ChatMessage } from '../../ai/providers/types'
import { useSpeaker } from '../../ai/tts'
import { AttemptPanel, useAttempt, type AttemptValue } from '../../components/Attempt'
import { iconByName } from '../../components/icons'
import { MetricChips } from '../../components/MetricChips'
import { LevelPicker, PracticeShell } from '../../components/PracticeShell'
import { Button, Confirm, Empty, LinkButton, Note } from '../../components/ui'
import { ROLEPLAY_MAX_TURNS } from '../../config/site'
import { situations, type Situation } from '../../content'
import { saveSession } from '../../db'
import type { Turn } from '../../db/types'
import { ko } from '../../i18n/ko'
import { firstResponseSec, mergeMetrics, type SpeechMetrics } from '../../lib/metrics'
import { usePrefs } from '../../lib/prefs'
import { ROLEPLAY_OPENING, roleplayPrompt, type Level } from '../../prompts/roleplay'

const t = ko.practice.talk

interface UserTurnData {
  metrics: SpeechMetrics
  blob: Blob | null
}

export function Conversation({ situation, level, onExit }: { situation: Situation; level: Level; onExit: () => void }) {
  const navigate = useNavigate()
  const speaker = useSpeaker()
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [phase, setPhase] = useState<'thinking' | 'speaking' | 'yours' | 'error' | 'saving'>('thinking')
  const [error, setError] = useState<'offline' | 'failed' | 'save' | null>(null)
  const [hideText, setHideText] = useState(false)
  const [asking, setAsking] = useState(false)
  const data = useRef<UserTurnData[]>([])
  const promptEndedAt = useRef<number | null>(null)
  const abort = useRef<AbortController | null>(null)
  const log = useRef<HTMLOListElement>(null)
  const userTurns = turns.filter((x) => x.role === 'user').length
  const plan = situation.levels[level]

  const ask = async (history: Turn[]) => {
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setPhase('thinking')
    setError(null)
    setDraft('')
    const messages: ChatMessage[] = [
      { role: 'system', content: roleplayPrompt({ level, situation: situation.situation, aiRole: situation.aiRole, learnerRole: situation.learnerRole }) },
      { role: 'user', content: ROLEPLAY_OPENING },
      ...history.map((x) => ({ role: x.role, content: x.text })),
    ]
    let reply: string
    try {
      reply = await localProvider.chat(messages, { mode: 'roleplay', signal: controller.signal, onToken: (s) => !controller.signal.aborted && setDraft(s) })
    } catch (e) {
      if (controller.signal.aborted) return
      setDraft('')
      setError(e instanceof AiError && e.code === 'offline' ? 'offline' : 'failed')
      setPhase('error')
      return
    }
    if (controller.signal.aborted) return
    setDraft('')
    setTurns([...history, { role: 'assistant', text: reply }])
    setPhase('speaking')
    await speaker.play(reply)
    if (controller.signal.aborted) return
    // 질문을 다 들은 순간부터 학습자의 첫 응답 시간을 잰다.
    promptEndedAt.current = Date.now()
    setPhase((p) => (p === 'speaking' ? 'yours' : p))
  }
  const askRef = useRef(ask)
  askRef.current = ask
  useEffect(() => {
    void askRef.current([])
    return () => abort.current?.abort()
  }, [])
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [turns, draft])

  const finish = async (all: Turn[]) => {
    abort.current?.abort()
    speaker.stop()
    setPhase('saving')
    const said = all.filter((x) => x.role === 'user').map((x) => x.text)
    try {
      const id = await saveSession(
        {
          kind: 'talk',
          title: `${situation.titleKo} (${ko.level[level]})`,
          reference: `${situation.situation} The learner is ${situation.learnerRole}.`,
          transcript: said.join('\n'),
          turns: all,
          metrics: mergeMetrics(data.current.map((d) => d.metrics)),
        },
        data.current.flatMap((d) => (d.blob ? [d.blob] : [])),
      )
      void navigate(`/practice/feedback?session=${id}&generate=1`)
    } catch {
      setError('save')
      setPhase('error')
    }
  }

  const onSpoken = (v: AttemptValue) => {
    const responseSec = v.recording ? firstResponseSec(promptEndedAt.current, v.recording.startedAt, v.recording.analysis.onsetSec) : null
    data.current.push({ metrics: { ...v.metrics, firstResponseSec: responseSec === null ? null : Math.round(responseSec * 10) / 10 }, blob: v.recording?.blob ?? null })
    const next: Turn[] = [...turns, { role: 'user', text: v.transcript }]
    setTurns(next)
    attemptRef.current?.reset()
    if (data.current.length >= ROLEPLAY_MAX_TURNS) void finish(next)
    else void ask(next)
  }
  const attempt = useAttempt(onSpoken)
  const attemptRef = useRef(attempt)
  attemptRef.current = attempt

  /** 받아쓰기가 크게 틀렸을 때, 엉뚱한 말로 대화와 피드백이 이어지지 않게 되돌린다. */
  const undo = () => {
    const last = turns.map((x) => x.role).lastIndexOf('user')
    if (last < 0) return
    abort.current?.abort()
    speaker.stop()
    data.current.pop()
    setTurns(turns.slice(0, last))
    setDraft('')
    setError(null)
    promptEndedAt.current = null
    setPhase('yours')
  }

  const lastAi = turns.findLast((x) => x.role === 'assistant')?.text
  return (
    <div className="space-y-5">
      <section className="card p-5">
        <h2 className="text-xl">{situation.titleKo}</h2>
        <p className="mt-1">
          <b>{t.goal}</b> {plan.goalKo}
        </p>
        <p className="mt-3 text-[0.95rem] text-soft">{t.expressions}</p>
        <ul className="mt-1 flex flex-wrap gap-2">
          {plan.expressions.map((e) => (
            <li key={e} lang="en" className="en rounded-lg bg-navy-pale px-3 py-1">
              {e}
            </li>
          ))}
        </ul>
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-2">
          <p className="font-semibold tabular-nums">{t.turn(userTurns, ROLEPLAY_MAX_TURNS)}</p>
          <Button look="quiet" icon={hideText ? Eye : EyeOff} aria-pressed={hideText} onClick={() => setHideText(!hideText)}>
            {hideText ? t.showText : t.hideText}
          </Button>
        </div>
        <ol ref={log} aria-label={t.logLabel} aria-live="polite" tabIndex={0} className="max-h-[50dvh] min-h-48 space-y-4 overflow-y-auto p-5">
          {[...turns, ...(draft ? [{ role: 'assistant' as const, text: draft }] : [])].map((x, i) => (
            <li key={i} className={x.role === 'user' ? 'ml-8 text-right' : 'mr-8'}>
              <span className="block text-[0.9rem] text-soft">{x.role === 'user' ? t.you : t.partner}</span>
              <span className={`inline-block rounded-2xl px-4 py-2 text-left ${x.role === 'user' ? 'bg-navy-pale' : 'bg-gold-pale'}`}>
                {x.role === 'assistant' && hideText ? (
                  t.textHidden
                ) : (
                  <span className="en text-lg" lang="en">
                    {x.text}
                  </span>
                )}
              </span>
            </li>
          ))}
          {phase === 'thinking' && !draft && (
            <li className="flex items-center gap-2 text-soft">
              <LoaderCircle size={18} aria-hidden className="animate-spin" />
              {t.thinking}
            </li>
          )}
        </ol>
      </section>

      {phase === 'error' && (
        <Note tone="stop" icon={CircleAlert} live>
          <p>{error === 'offline' ? ko.connection.lost : error === 'save' ? ko.common.saveFailed : ko.connection.detail['ollama-not-running']}</p>
          <Button look="outline" icon={RotateCcw} className="mt-3" onClick={() => void (error === 'save' ? finish(turns) : ask(turns))}>
            {t.retry}
          </Button>
        </Note>
      )}
      {(phase === 'yours' || phase === 'speaking') && <AttemptPanel attempt={attempt} speaker={speaker} />}
      {phase === 'saving' && (
        <Note icon={LoaderCircle} live>
          {ko.practice.feedback.loading}
        </Note>
      )}
      <div className="flex flex-wrap gap-3">
        {lastAi && phase === 'yours' && (
          <Button look="outline" icon={Volume2} onClick={() => void speaker.play(lastAi, 0.85).then(() => (promptEndedAt.current = Date.now()))}>
            {t.replay}
          </Button>
        )}
        {userTurns > 0 && phase !== 'saving' && (
          <Button look="outline" icon={Undo2} onClick={undo}>
            {t.undo}
          </Button>
        )}
        <Button look="outline" icon={Flag} disabled={userTurns === 0 || phase === 'saving'} onClick={() => void finish(turns)}>
          {t.end}
        </Button>
        <Button look="quiet" onClick={() => (userTurns ? setAsking(true) : onExit())}>
          {t.quit}
        </Button>
      </div>
      {userTurns === 0 && <p className="text-soft">{t.needOne}</p>}
      {data.current.length > 0 && <MetricChips metrics={data.current.at(-1)!.metrics} />}
      <Confirm open={asking} title={t.quit} desc={t.confirmQuit} yes={t.quit} onYes={onExit} onClose={() => setAsking(false)} />
    </div>
  )
}

export function Talk() {
  const { ready } = useConnection()
  const { level } = usePrefs()
  const [picked, setPicked] = useState<Situation>(situations[0]!)
  const [talking, setTalking] = useState<{ situation: Situation; level: Level } | null>(null)
  // 대화 중에 연결이 잠깐 끊겨도 지금까지의 대화를 지우지 않는다.
  if (talking)
    return (
      <PracticeShell step="talk">
        <Conversation {...talking} onExit={() => setTalking(null)} />
      </PracticeShell>
    )
  if (!ready.chat)
    return (
      <PracticeShell step="talk">
        <Empty title={t.locked} desc={t.lockedDesc}>
          <LinkButton to="/setup" icon={Lock}>
            {ko.connection.setup}
          </LinkButton>
          <LinkButton to="/practice/make" look="outline">
            {t.lockedMake}
          </LinkButton>
        </Empty>
      </PracticeShell>
    )
  return (
    <PracticeShell step="talk">
      <LevelPicker />
      <fieldset>
        <legend className="text-xl font-bold">{t.choose}</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {situations.map((s) => {
            const Icon = iconByName(s.icon)
            return (
              <label key={s.id} className="card flex items-start gap-3 p-4 has-checked:border-gold has-checked:bg-gold-pale has-focus-visible:outline-3 has-focus-visible:outline-navy">
                <input type="radio" name="situation" className="mt-1.5 size-4 accent-gold-deep" checked={picked.id === s.id} onChange={() => setPicked(s)} />
                <Icon size={24} aria-hidden className="mt-0.5 shrink-0 text-gold-deep" />
                <span>
                  <span className="block font-bold">{s.titleKo}</span>
                  <span className="block text-[0.95rem] text-soft">{s.levels[level].goalKo}</span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <Button onClick={() => setTalking({ situation: picked, level })}>{t.start}</Button>
    </PracticeShell>
  )
}
