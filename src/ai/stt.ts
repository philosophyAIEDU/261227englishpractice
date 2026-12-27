import { useEffect } from 'react'
import { usePrefs } from '../lib/prefs'
import { startBrowserModel, useBrowserModel } from './browserModels'
import { useConnection } from './connection'
import { browserProvider } from './providers/browser'
import { localProvider } from './providers/local'

export type SttEngine = 'local' | 'browser' | 'none'

/** 로컬 AI가 있으면 그것을, 없으면 브라우저 AI를 쓴다. */
export function useStt() {
  const { ready } = useConnection()
  const { consentStt } = usePrefs()
  const model = useBrowserModel('stt')
  useEffect(() => {
    // 전에 동의하고 받아 둔 사람에게 매번 다시 묻지 않는다.
    if (!ready.stt && consentStt) void startBrowserModel('stt')
  }, [ready.stt, consentStt])
  const engine: SttEngine = ready.stt ? 'local' : model.state === 'ready' ? 'browser' : 'none'
  return { engine, transcribe: (samples: Float32Array) => (engine === 'local' ? localProvider : browserProvider).transcribe(samples) }
}
