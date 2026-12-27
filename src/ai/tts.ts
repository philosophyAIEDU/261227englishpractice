import { useCallback, useEffect, useRef, useState } from 'react'
import type { VoiceId } from '../config/models'
import { usePrefs } from '../lib/prefs'
import { startBrowserModel, useBrowserModel } from './browserModels'
import { useConnection } from './connection'
import { browserProvider } from './providers/browser'
import { localProvider } from './providers/local'

const cache = new Map<string, Blob>()
const CACHE_LIMIT = 60

async function synthesize(engine: 'local' | 'browser', text: string, voice: VoiceId): Promise<Blob> {
  const key = `${engine}|${voice}|${text}`
  const hit = cache.get(key)
  if (hit) return hit
  const blob = await (engine === 'local' ? localProvider : browserProvider).synthesize(text, voice)
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!)
  cache.set(key, blob)
  return blob
}

function englishVoice(): Promise<SpeechSynthesisVoice | null> {
  const synth = window.speechSynthesis
  if (!synth) return Promise.resolve(null)
  const pick = () => {
    const list = synth.getVoices().filter((v) => v.lang.startsWith('en'))
    return list.find((v) => v.lang === 'en-US') ?? list[0] ?? null
  }
  const now = pick()
  if (now) return Promise.resolve(now)
  // Chrome은 목소리 목록을 늦게 채운다.
  return new Promise((resolve) => {
    const done = () => resolve(pick())
    synth.addEventListener('voiceschanged', done, { once: true })
    setTimeout(done, 1500)
  })
}

export type SpeakerStatus = 'idle' | 'loading' | 'playing' | 'error'

/** 화면마다 하나씩 쓴다. 새 소리를 재생하면 앞의 소리는 멈춘다. */
export function useSpeaker() {
  const { ready } = useConnection()
  const { voice, consentTts } = usePrefs()
  const model = useBrowserModel('tts')
  const [status, setStatus] = useState<SpeakerStatus>('idle')
  const [current, setCurrent] = useState<string | null>(null)
  const stopRef = useRef<() => void>(() => {})
  const token = useRef(0)

  useEffect(() => {
    if (!ready.tts && consentTts) void startBrowserModel('tts')
  }, [ready.tts, consentTts])

  const engine = ready.tts ? 'local' : model.state === 'ready' ? 'browser' : 'system'

  const stop = useCallback(() => {
    token.current++
    stopRef.current()
    stopRef.current = () => {}
    setStatus('idle')
    setCurrent(null)
  }, [])
  useEffect(() => stop, [stop])

  const playSystem = useCallback(async (text: string, rate: number, mine: number, onStart: () => void): Promise<boolean> => {
    const v = await englishVoice()
    if (!v || token.current !== mine) return false
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text)
      u.voice = v
      u.lang = v.lang
      u.rate = rate
      const watchdog = setTimeout(() => (window.speechSynthesis.cancel(), resolve(false)), 5000)
      u.onstart = () => (clearTimeout(watchdog), onStart())
      u.onend = () => (clearTimeout(watchdog), resolve(true))
      u.onerror = () => (clearTimeout(watchdog), resolve(false))
      stopRef.current = () => window.speechSynthesis.cancel()
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(u)
    })
  }, [])

  /** 끝까지 재생했으면 true */
  const play = useCallback(
    async (text: string, rate = 1): Promise<boolean> => {
      stop()
      const mine = token.current
      const alive = () => token.current === mine
      setCurrent(text)
      setStatus('loading')
      let ok = false
      if (engine !== 'system') {
        try {
          const blob = await synthesize(engine, text, voice)
          if (!alive()) return false
          ok = await playBlob(blob, rate, (s) => (stopRef.current = s), () => alive() && setStatus('playing'))
        } catch (e) {
          console.warn('tts failed, falling back', e)
        }
      }
      if (!ok && alive()) ok = await playSystem(text, rate, mine, () => alive() && setStatus('playing'))
      if (!alive()) return false
      setStatus(ok ? 'idle' : 'error')
      setCurrent(null)
      return ok
    },
    [engine, voice, stop, playSystem],
  )

  const playRecording = useCallback(
    async (blob: Blob, key: string) => {
      stop()
      const mine = token.current
      setCurrent(key)
      await playBlob(blob, 1, (s) => (stopRef.current = s), () => token.current === mine && setStatus('playing'))
      if (token.current !== mine) return
      setStatus('idle')
      setCurrent(null)
    },
    [stop],
  )

  return { status, current, engine, play, playRecording, stop }
}
export type SpeakerHandle = ReturnType<typeof useSpeaker>

function playBlob(blob: Blob, rate: number, onStop: (stop: () => void) => void, onStart: () => void): Promise<boolean> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    audio.preservesPitch = true
    audio.playbackRate = rate
    const finish = (ok: boolean) => {
      URL.revokeObjectURL(url)
      resolve(ok)
    }
    audio.onended = () => finish(true)
    audio.onerror = () => finish(false)
    onStop(() => {
      audio.pause()
      finish(false)
    })
    audio.play().then(onStart, () => finish(false))
  })
}
