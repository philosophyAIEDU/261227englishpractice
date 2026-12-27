import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getPrefs, setPrefs, usePrefs } from '../lib/prefs'
import { fetchHealth, type Health } from './providers/local'

export type ConnectionStatus = 'off' | 'checking' | 'connected' | 'lost'
interface Connection {
  status: ConnectionStatus
  health: Health | null
  ready: { stt: boolean; chat: boolean; tts: boolean }
  /** 사용자가 버튼을 눌렀을 때 부른다. 브라우저 허용 창에 답할 시간을 준다. */
  connect: () => Promise<boolean>
  disconnect: () => void
}

const NONE = { stt: false, chat: false, tts: false }
const ConnectionContext = createContext<Connection>({ status: 'off', health: null, ready: NONE, connect: async () => false, disconnect: () => {} })
export const useConnection = () => useContext(ConnectionContext)

const ASK_TIMEOUT = 60_000
const POLL_TIMEOUT = 6_000

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const { localEnabled } = usePrefs()
  const [status, setStatus] = useState<ConnectionStatus>(localEnabled ? 'checking' : 'off')
  const [health, setHealth] = useState<Health | null>(null)
  const busy = useRef<Promise<boolean> | null>(null)

  const probe = useCallback((timeout: number) => {
    busy.current ??= fetchHealth(AbortSignal.timeout(timeout))
      .then((h) => {
        setHealth(h)
        setStatus('connected')
        return true
      })
      .catch(() => {
        setHealth(null)
        setStatus('lost')
        return false
      })
      .finally(() => {
        busy.current = null
      })
    return busy.current
  }, [])

  const connect = useCallback(async () => {
    setStatus('checking')
    const ok = await probe(ASK_TIMEOUT)
    if (ok) setPrefs({ localEnabled: true })
    return ok
  }, [probe])

  const disconnect = useCallback(() => {
    setPrefs({ localEnabled: false })
    setHealth(null)
    setStatus('off')
  }, [])

  const settled = !!health && Object.values(health.models).every((m) => m.state === 'ready')
  useEffect(() => {
    if (!localEnabled) return
    void probe(POLL_TIMEOUT)
    const timer = setInterval(
      () => {
        if (document.visibilityState === 'visible' && getPrefs().localEnabled) void probe(POLL_TIMEOUT)
      },
      settled ? 30_000 : 5_000,
    )
    return () => clearInterval(timer)
  }, [localEnabled, settled, probe])

  const value = useMemo<Connection>(() => {
    const is = (k: 'stt' | 'chat' | 'tts') => status === 'connected' && health?.models[k].state === 'ready'
    // 대화 모델은 아직 메모리에 올라가는 중이어도 요청을 받을 수 있다. 조금 느릴 뿐이다.
    const chat = status === 'connected' && ['ready', 'loading'].includes(health?.models.chat.state ?? '')
    return { status, health, ready: { stt: is('stt'), tts: is('tts'), chat }, connect, disconnect }
  }, [status, health, connect, disconnect])

  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>
}
