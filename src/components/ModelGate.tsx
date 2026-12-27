import { useEffect, useState } from 'react'
import { CircleAlert, Download } from 'lucide-react'
import { sttDownloadMB, startBrowserModel, TTS_DOWNLOAD_MB, useBrowserModel } from '../ai/browserModels'
import { ko } from '../i18n/ko'
import { Button, Note } from './ui'

const t = ko.models

/** 큰 파일을 받기 전에 용량을 알리고 동의를 구한다. */
export function ModelGate({ model }: { model: 'stt' | 'tts' }) {
  const status = useBrowserModel(model)
  const [mb, setMb] = useState<number | null>(model === 'tts' ? TTS_DOWNLOAD_MB : null)
  useEffect(() => {
    if (model === 'stt') void sttDownloadMB().then(setMb)
  }, [model])
  if (status.state === 'ready' || mb === null) return null
  const percent = Math.round(status.ratio * 100)
  return (
    <div className="card p-5">
      <h3 className="text-lg">{model === 'stt' ? t.sttTitle : t.ttsTitle}</h3>
      <p className="mt-1 text-soft">{model === 'stt' ? t.sttDesc(mb) : t.ttsDesc(mb)}</p>
      <div className="mt-4">
        {status.state === 'loading' ? (
          <div>
            <div role="progressbar" aria-label={t.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-3 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gold" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 tabular-nums">{percent >= 99 ? t.preparing : `${t.loading} ${percent}%`}</p>
          </div>
        ) : (
          <>
            {status.state === 'error' && (
              <div className="mb-3">
                <Note tone="stop" icon={CircleAlert} live>
                  {t.failed}
                </Note>
              </div>
            )}
            <Button icon={Download} look={model === 'stt' ? 'primary' : 'outline'} onClick={() => void startBrowserModel(model)}>
              {t.agree(mb)}
            </Button>
            <p className="mt-2 text-[0.95rem] text-soft">{t.data}</p>
          </>
        )}
      </div>
    </div>
  )
}
