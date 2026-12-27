import { useCallback, useId, useRef, useState } from 'react'
import { CircleAlert, Headphones, LoaderCircle, RotateCcw, Square } from 'lucide-react'
import type { SpeakerHandle } from '../ai/tts'
import { useStt } from '../ai/stt'
import type { RecordingResult } from '../audio/useRecorder'
import { computeMetrics, type SpeechMetrics } from '../lib/metrics'
import { ko } from '../i18n/ko'
import { ModelGate } from './ModelGate'
import { Recorder } from './Recorder'
import { Button, Note } from './ui'

const t = ko.transcript

export interface AttemptValue {
  recording: RecordingResult | null
  transcript: string
  metrics: SpeechMetrics
}
type Phase = 'ready' | 'transcribing' | 'waiting' | 'failed' | 'empty' | 'done'

/** 녹음 → 받아쓰기 → 결과. 받아쓰기 AI가 없어도 녹음을 듣고 직접 입력해 이어 갈 수 있다. */
export function useAttempt(onDone?: (v: AttemptValue) => void) {
  const stt = useStt()
  const [phase, setPhase] = useState<Phase>('ready')
  const [recording, setRecording] = useState<RecordingResult | null>(null)
  const [value, setValue] = useState<AttemptValue | null>(null)
  const run = useRef(0)

  const finish = (rec: RecordingResult | null, transcript: string) => {
    const v = { recording: rec, transcript, metrics: computeMetrics(transcript, rec?.analysis ?? null) }
    setValue(v)
    setPhase('done')
    onDone?.(v)
  }
  const transcribe = async (rec: RecordingResult) => {
    const mine = ++run.current
    if (stt.engine === 'none') {
      setPhase('waiting')
      return
    }
    setPhase('transcribing')
    try {
      const text = await stt.transcribe(rec.samples)
      if (run.current !== mine) return
      if (text) finish(rec, text)
      else setPhase('empty')
    } catch {
      if (run.current === mine) setPhase('failed')
    }
  }
  const accept = (rec: RecordingResult) => {
    setRecording(rec)
    setValue(null)
    void transcribe(rec)
  }
  const reset = useCallback(() => {
    run.current++
    setPhase('ready')
    setRecording(null)
    setValue(null)
  }, [])
  return { phase, recording, value, engine: stt.engine, accept, transcribe, reset, setManual: (text: string) => finish(recording, text) }
}
export type AttemptHandle = ReturnType<typeof useAttempt>

export function MyRecording({ speaker, blob }: { speaker: SpeakerHandle; blob: Blob }) {
  const playing = speaker.current === 'mine' && speaker.status === 'playing'
  return playing ? (
    <Button look="outline" icon={Square} onClick={speaker.stop}>
      {ko.speaker2.stop}
    </Button>
  ) : (
    <Button look="outline" icon={Headphones} onClick={() => void speaker.playRecording(blob, 'mine')}>
      {ko.recorder.mine}
    </Button>
  )
}

export function AttemptPanel({ attempt, speaker, maxSec }: { attempt: AttemptHandle; speaker: SpeakerHandle; maxSec?: number }) {
  const { phase, recording, engine } = attempt
  const id = useId()
  const [manual, setManual] = useState('')
  const [showManual, setShowManual] = useState(false)
  if (phase === 'done') return null
  return (
    <div className="space-y-4">
      {phase === 'transcribing' ? (
        <Note icon={LoaderCircle} live>
          {t.transcribing}
        </Note>
      ) : (
        <Recorder onResult={attempt.accept} onStart={speaker.stop} maxSec={maxSec} />
      )}
      {phase === 'failed' && (
        <Note tone="stop" icon={CircleAlert} live>
          {t.failed}
        </Note>
      )}
      {phase === 'empty' && (
        <Note tone="warn" icon={CircleAlert} live>
          {t.empty}
        </Note>
      )}
      {recording && phase !== 'transcribing' && (
        <div className="flex flex-wrap gap-3">
          <MyRecording speaker={speaker} blob={recording.blob} />
          {engine !== 'none' && (
            <Button look="outline" icon={RotateCcw} onClick={() => void attempt.transcribe(recording)}>
              {t.title}
            </Button>
          )}
        </div>
      )}
      {engine === 'none' && <ModelGate model="stt" />}
      {(engine === 'none' || phase === 'failed' || phase === 'empty') &&
        (showManual ? (
          <form
            className="card space-y-3 p-5"
            onSubmit={(e) => {
              e.preventDefault()
              if (manual.trim()) attempt.setManual(manual.trim())
            }}
          >
            <label htmlFor={id} className="block font-semibold">
              {t.manualLabel}
            </label>
            <textarea id={id} lang="en" rows={3} maxLength={2000} value={manual} onChange={(e) => setManual(e.target.value)} className="en w-full rounded-xl border border-gold bg-white p-3 text-lg" />
            <Button type="submit" disabled={!manual.trim()}>
              {t.manualDone}
            </Button>
          </form>
        ) : (
          <Button look="quiet" onClick={() => setShowManual(true)}>
            {t.manual}
          </Button>
        ))}
    </div>
  )
}
