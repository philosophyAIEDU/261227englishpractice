import { useState } from 'react'
import { Eye, EyeOff, RotateCcw } from 'lucide-react'
import { ko } from '../i18n/ko'
import { Button } from './ui'

const t = ko.home.demo

/** 설명 대신 사이트의 핵심 방법을 첫 화면에서 직접 해 보게 한다. */
export function SpeakAgainDemo() {
  const [stage, setStage] = useState<'seen' | 'covered' | 'checked'>('seen')
  const covered = stage === 'covered'
  return (
    <section aria-label={t.label} className="card overflow-hidden shadow-sm">
      <h2 className="bg-gold px-5 py-3 text-lg text-ink">{t.label}</h2>
      <div className="space-y-5 p-5 sm:p-6">
        <div>
          <p className="font-semibold">1. {t.first}</p>
          <p className="en mt-1 text-xl" lang="en">
            {t.firstSaid}
          </p>
        </div>
        <div className="border-t border-line pt-5">
          <p className="font-semibold">2. {t.fix}</p>
          <div aria-live="polite" className="mt-1 min-h-[4.5rem]">
            {covered ? (
              <p className="grid min-h-[4.5rem] place-items-center rounded-lg bg-ink px-4 text-center text-cream">{t.covered}</p>
            ) : (
              <>
                <p className="en text-xl" lang="en">
                  {t.fixSaid}
                </p>
                <p className="mt-1 text-soft">{t.fixWhy}</p>
              </>
            )}
          </div>
        </div>
        <div className="border-t border-line pt-5">
          <p className="mb-3 font-semibold">3. {t.again}</p>
          {stage === 'seen' && (
            <Button look="outline" icon={EyeOff} onClick={() => setStage('covered')}>
              {t.cover}
            </Button>
          )}
          {covered && (
            <Button look="outline" icon={Eye} onClick={() => setStage('checked')}>
              {t.reveal}
            </Button>
          )}
          {stage === 'checked' && (
            <>
              <p>{t.done}</p>
              <Button look="quiet" icon={RotateCcw} onClick={() => setStage('seen')} className="-ml-3">
                {t.restart}
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
