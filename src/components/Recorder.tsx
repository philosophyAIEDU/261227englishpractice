import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleAlert, Mic, Square } from 'lucide-react'
import { MAX_RECORD_SEC } from '../config/site'
import { useRecorder, type RecordingResult } from '../audio/useRecorder'
import { ko } from '../i18n/ko'
import { LevelMeter } from './LevelMeter'
import { Note } from './ui'

const t = ko.recorder
/** 이보다 짧게 누르면 "한 번 누르기"로 본다. 계속 누르고 있기 어려운 사람도 쓸 수 있어야 한다. */
const TAP_MS = 400

const typing = (el: Element | null) => !!el?.closest('input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]')
const otherControl = (el: Element | null) => !!el?.closest('button, a, summary, input, label, dialog')

export function Recorder({ onResult, onStart, maxSec = MAX_RECORD_SEC, disabled }: { onResult: (r: RecordingResult) => void; onStart?: () => void; maxSec?: number; disabled?: boolean }) {
  const { state, error, level, elapsed, start, stop } = useRecorder(onResult, maxSec)
  const [latched, setLatched] = useState(false)
  const pressedAt = useRef<number | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const recording = state === 'recording'

  const press = useCallback(() => {
    if (disabled) return
    if (state === 'recording') {
      stop()
      return
    }
    if (state !== 'idle') return
    pressedAt.current = Date.now()
    setLatched(false)
    onStart?.()
    void start()
  }, [disabled, state, start, stop, onStart])

  const release = useCallback(() => {
    const at = pressedAt.current
    pressedAt.current = null
    if (at === null) return
    // 마이크 허용 창에 답하는 동안 손을 뗀 경우도 계속 녹음으로 둔다.
    if (Date.now() - at < TAP_MS || state !== 'recording') setLatched(true)
    else stop()
  }, [state, stop])

  useEffect(() => {
    const isOurs = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null
      if (typing(el) || document.querySelector('dialog[open]')) return false
      return el === button.current || !otherControl(el)
    }
    const down = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !isOurs(e.target)) return
      e.preventDefault()
      if (!e.repeat) press()
    }
    const up = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      if (isOurs(e.target)) e.preventDefault()
      release()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [press, release])

  const label = { idle: t.hold, starting: t.starting, recording: latched ? t.recordingLatched : t.recording, processing: t.processing }[state]
  return (
    <div className="space-y-3">
      <button
        ref={button}
        type="button"
        disabled={disabled || state === 'processing'}
        onPointerDown={(e) => e.button === 0 && press()}
        // Enter 키와 스크린리더의 "누르기"는 포인터 이벤트 없이 click만 보낸다.
        onClick={(e) => {
          if (e.detail !== 0) return
          press()
          release()
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`flex min-h-20 w-full touch-none items-center justify-center gap-3 rounded-2xl px-5 text-lg font-bold select-none disabled:opacity-55 ${recording ? 'bg-stop text-white' : 'bg-gold-bright text-ink hover:bg-[#e3aa18]'}`}
      >
        {recording ? <Square size={24} aria-hidden fill="currentColor" className="shrink-0" /> : <Mic size={26} aria-hidden className="shrink-0" />}
        <span aria-live="polite">{label}</span>
      </button>
      {recording ? (
        <LevelMeter level={level} elapsed={elapsed} max={maxSec} />
      ) : error ? (
        <Note tone="stop" icon={CircleAlert} live>
          {t.errors[error]}
        </Note>
      ) : (
        <p className="text-[0.95rem] text-soft">{t.help}</p>
      )}
    </div>
  )
}
