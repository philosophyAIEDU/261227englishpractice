import { useRef, useState } from 'react'
import { CircleAlert, CircleCheck, Download, Trash2, Upload } from 'lucide-react'
import { useConnection } from '../../ai/connection'
import { Button, Confirm, Note } from '../../components/ui'
import { wipeAll } from '../../db'
import { exportBackup, importBackup } from '../../db/backup'
import { ko } from '../../i18n/ko'
import { resetPrefs } from '../../lib/prefs'

const t = ko.records.data
export function DataPage() {
  const { disconnect } = useConnection()
  const [audio, setAudio] = useState(false)
  const [asking, setAsking] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const attempt = async (job: () => Promise<{ ok: boolean; text: string } | null>) => {
    try {
      setMessage(await job())
    } catch {
      setMessage({ ok: false, text: t.failed })
    }
  }
  const download = () =>
    attempt(async () => {
      const url = URL.createObjectURL(await exportBackup(audio))
      const a = document.createElement('a')
      a.href = url
      a.download = `ai-wings-${new Date().toLocaleDateString('sv-SE')}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      return null
    })
  const upload = (f: File) =>
    attempt(async () => {
      const r = await importBackup(await f.text())
      return r.ok ? { ok: true, text: t.imported(r.sessions, r.cards) } : { ok: false, text: t.importErr[r.error] }
    })
  const wipe = () =>
    attempt(async () => {
      setAsking(false)
      await wipeAll()
      resetPrefs()
      disconnect()
      return { ok: true, text: t.wiped }
    })
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {message && (
        <Note tone={message.ok ? 'ok' : 'stop'} icon={message.ok ? CircleCheck : CircleAlert} live>
          {message.text}
        </Note>
      )}
      <section className="card space-y-3 p-6">
        <h2 className="text-xl">{t.export}</h2>
        <p>{t.exportDesc}</p>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" className="size-5 accent-gold-deep" checked={audio} onChange={(e) => setAudio(e.target.checked)} />
          {t.audio}
        </label>
        <Button icon={Download} onClick={() => void download()}>
          {t.exportBtn}
        </Button>
      </section>
      <section className="card space-y-3 p-6">
        <h2 className="text-xl">{t.import}</h2>
        <p>{t.importDesc}</p>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label={t.importBtn}
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void upload(f)
          }}
        />
        <Button look="outline" icon={Upload} onClick={() => file.current?.click()}>
          {t.importBtn}
        </Button>
      </section>
      <section className="card space-y-3 border-stop p-6">
        <h2 className="text-xl">{t.wipe}</h2>
        <p>{t.wipeDesc}</p>
        <Button look="danger" icon={Trash2} onClick={() => setAsking(true)}>
          {t.wipeBtn}
        </Button>
      </section>
      <Confirm open={asking} title={t.wipeConfirm} desc={t.wipeConfirmDesc} yes={t.wipeYes} onYes={() => void wipe()} onClose={() => setAsking(false)} />
    </div>
  )
}
