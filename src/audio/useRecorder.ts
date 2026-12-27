import { useCallback, useEffect, useRef, useState } from 'react'
import { MAX_RECORD_SEC } from '../config/site'
import { usePrefs } from '../lib/prefs'
import { analyzeSpeech, type SpeechAnalysis } from './analysis'
import { decodeToMono16k, STT_RATE } from './wav'

export interface RecordingResult {
  blob: Blob
  samples: Float32Array
  analysis: SpeechAnalysis
  startedAt: number
}
export type RecorderError = 'denied' | 'missing' | 'failed' | 'silent'
export type RecorderState = 'idle' | 'starting' | 'recording' | 'processing'

const SILENCE_TO_STOP_SEC = 2
const SPEECH_LEVEL = 0.02

export function useRecorder(onResult: (r: RecordingResult) => void, maxSec = MAX_RECORD_SEC) {
  const { autoStop } = usePrefs()
  const [state, setState] = useState<RecorderState>('idle')
  const [error, setError] = useState<RecorderError | null>(null)
  const [level, setLevel] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const stateRef = useRef<RecorderState>('idle')
  const recorder = useRef<MediaRecorder | null>(null)
  const cleanup = useRef<() => void>(() => {})
  const latest = useRef({ onResult, autoStop })
  latest.current = { onResult, autoStop }
  const mounted = useRef(true)

  const go = (s: RecorderState) => {
    stateRef.current = s
    if (mounted.current) setState(s)
  }

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }, [])

  const start = useCallback(async () => {
    if (stateRef.current !== 'idle') return
    go('starting')
    setError(null)
    setElapsed(0)
    let stream: MediaStream
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError')
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    } catch (e) {
      const name = e instanceof DOMException ? e.name : ''
      setError(name === 'NotAllowedError' ? 'denied' : name === 'NotFoundError' ? 'missing' : 'failed')
      go('idle')
      return
    }
    if (!mounted.current) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    try {
      const mime = ['audio/webm;codecs=opus', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported(m))
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      const chunks: Blob[] = []
      const ctx = new AudioContext()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 1024
      ctx.createMediaStreamSource(stream).connect(analyser)
      const buffer = new Float32Array(analyser.fftSize)
      const startedAt = Date.now()
      let heard = false
      let lastLoud = startedAt
      const timer = setInterval(() => {
        analyser.getFloatTimeDomainData(buffer)
        const rms = Math.sqrt(buffer.reduce((s, v) => s + v * v, 0) / buffer.length)
        const now = Date.now()
        if (rms > SPEECH_LEVEL) {
          heard = true
          lastLoud = now
        }
        setLevel(Math.min(1, rms * 6))
        setElapsed((now - startedAt) / 1000)
        const silentTooLong = latest.current.autoStop && heard && now - lastLoud > SILENCE_TO_STOP_SEC * 1000
        if (now - startedAt >= maxSec * 1000 || silentTooLong) stop()
      }, 80)
      cleanup.current = () => {
        clearInterval(timer)
        stream.getTracks().forEach((t) => t.stop())
        void ctx.close()
        cleanup.current = () => {}
      }
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      rec.onstop = async () => {
        cleanup.current()
        recorder.current = null
        if (!mounted.current) return
        setLevel(0)
        go('processing')
        const blob = new Blob(chunks, { type: rec.mimeType.split(';')[0] || 'audio/webm' })
        try {
          const samples = await decodeToMono16k(blob)
          const analysis = analyzeSpeech(samples, STT_RATE)
          if (!mounted.current) return
          // 조용한 녹음을 넘기면 Whisper가 없는 말을 지어낼 수 있다.
          if (analysis.onsetSec === null) setError('silent')
          else latest.current.onResult({ blob, samples, analysis, startedAt })
        } catch {
          if (mounted.current) setError('failed')
        }
        go('idle')
      }
      rec.start()
      recorder.current = rec
      go('recording')
    } catch {
      stream.getTracks().forEach((t) => t.stop())
      setError('failed')
      go('idle')
    }
  }, [maxSec, stop])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (recorder.current?.state === 'recording') recorder.current.stop()
      cleanup.current()
    }
  }, [])

  return { state, error, level, elapsed, start, stop }
}
