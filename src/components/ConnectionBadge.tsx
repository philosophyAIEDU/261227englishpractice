import { useState } from 'react'
import { useNavigate } from 'react-router'
import { CircleAlert, CircleCheck, CircleDashed, Leaf, PlugZap } from 'lucide-react'
import { useConnection } from '../ai/connection'
import { ko } from '../i18n/ko'
import { isChromium } from '../lib/pcCheck'
import { Button, Dialog, Note } from './ui'

const t = ko.connection

export function ModelStates() {
  const { health } = useConnection()
  if (!health) return null
  return (
    <ul className="space-y-2">
      {(['stt', 'chat', 'tts'] as const).map((k) => {
        const m = health.models[k]
        const ok = m.state === 'ready'
        const Icon = ok ? CircleCheck : m.state === 'loading' ? CircleDashed : CircleAlert
        return (
          <li key={k} className="flex gap-3 rounded-xl border border-line bg-cream px-4 py-3">
            <Icon size={22} aria-hidden className={`mt-0.5 shrink-0 ${ok ? 'text-ok' : m.state === 'loading' ? 'text-warn' : 'text-stop'}`} />
            <div className="min-w-0">
              <p className="font-semibold">
                {t.models[k]}: {t.states[m.state]}
              </p>
              {m.detail && <p className="text-[0.95rem] break-words text-soft">{t.detail[m.detail] ?? m.detail}</p>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function ConnectionBadge() {
  const { status, health, connect, disconnect } = useConnection()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const connected = status === 'connected'
  const allReady = connected && !!health && Object.values(health.models).every((m) => m.state === 'ready')
  const loading = connected && !!health && Object.values(health.models).some((m) => m.state === 'loading')
  const label = connected ? (allReady ? t.connected : loading ? t.preparing : t.check) : t.light
  const Icon = connected ? PlugZap : Leaf
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-[0.95rem] font-semibold whitespace-nowrap ${allReady ? 'border-ok bg-ok-pale text-ok' : connected ? 'border-warn bg-warn-pale text-warn' : 'border-line bg-paper text-soft'}`}
      >
        <Icon size={18} aria-hidden />
        <span>{label}</span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.title}>
        <div className="mt-4 space-y-4">
          {connected ? <ModelStates /> : <p>{t.lightDesc}</p>}
          {status === 'lost' && (
            <Note tone="warn" icon={CircleAlert}>
              {t.lost}
            </Note>
          )}
          {!connected && !isChromium(navigator.userAgent) && (
            <Note tone="warn" icon={CircleAlert}>
              {t.unsupported}
            </Note>
          )}
          <div className="flex flex-wrap gap-3">
            {status === 'lost' && <Button onClick={() => void connect()}>{t.retry}</Button>}
            <Button
              look={status === 'lost' || connected ? 'outline' : 'primary'}
              onClick={() => {
                setOpen(false)
                void navigate('/setup')
              }}
            >
              {t.setup}
            </Button>
            {(connected || status === 'lost') && (
              <Button look="outline" onClick={disconnect}>
                {t.disconnect}
              </Button>
            )}
            <Button look="quiet" onClick={() => setOpen(false)}>
              {ko.common.close}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}
