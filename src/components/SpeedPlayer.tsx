import { useState } from 'react'
import { LoaderCircle, Square, Volume2 } from 'lucide-react'
import type { SpeakerHandle } from '../ai/tts'
import { ko } from '../i18n/ko'
import { Button, type Look } from './ui'

const t = ko.speaker2
export const SPEEDS = [0.7, 0.85, 1, 1.15] as const

export function PlayButton({ speaker, text, rate = 1, label = t.play, look = 'outline' }: { speaker: SpeakerHandle; text: string; rate?: number; label?: string; look?: Look }) {
  const mine = speaker.current === text
  if (mine && speaker.status === 'loading')
    return (
      <Button look={look} disabled icon={LoaderCircle}>
        {t.loading}
      </Button>
    )
  if (mine && speaker.status === 'playing')
    return (
      <Button look={look} icon={Square} onClick={speaker.stop}>
        {t.stop}
      </Button>
    )
  return (
    <Button look={look} icon={Volume2} onClick={() => void speaker.play(text, rate)}>
      {label}
    </Button>
  )
}

export function SpeedPlayer({ speaker, text, initial = 0.85 }: { speaker: SpeakerHandle; text: string; initial?: (typeof SPEEDS)[number] }) {
  const [rate, setRate] = useState<number>(initial)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <PlayButton speaker={speaker} text={text} rate={rate} look="primary" />
        <div role="group" aria-label={t.speed} className="flex overflow-hidden rounded-xl border border-gold">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === rate}
              onClick={() => {
                setRate(s)
                void speaker.play(text, s)
              }}
              className={`min-h-12 px-3 tabular-nums not-first:border-l not-first:border-gold ${s === rate ? 'bg-gold-pale font-bold' : 'bg-paper hover:bg-gold-pale'}`}
            >
              {s.toFixed(s * 10 === Math.round(s * 10) ? 1 : 2)}×
            </button>
          ))}
        </div>
      </div>
      {speaker.status === 'error' && (
        <p role="alert" className="text-stop">
          {t.error}
        </p>
      )}
    </div>
  )
}
