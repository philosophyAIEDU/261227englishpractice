import { useState, type ReactNode } from 'react'
import { ArrowRight, Check, CircleAlert, Save } from 'lucide-react'
import { STEPS, type StepId } from '../config/steps'
import { ko } from '../i18n/ko'
import { setPrefs, usePrefs } from '../lib/prefs'
import type { Level } from '../prompts/roleplay'
import { STEP_ICONS } from './icons'
import { Button, Choice, LinkButton, Note, PageHeader } from './ui'

const t = ko.practice
export const LEVELS: { value: Level; label: string }[] = (['beginner', 'intermediate', 'advanced'] as const).map((value) => ({ value, label: ko.level[value] }))

/** 모든 연습 화면의 공통 뼈대: 무엇인지 → 어떻게 하는지 → 연습 → 저장 → 다음 단계 */
export function PracticeShell({ step, children }: { step: StepId; children: ReactNode }) {
  const index = STEPS.findIndex((s) => s.id === step)
  const text = ko.steps[step]
  const Icon = STEP_ICONS[step]
  const next = STEPS[(index + 1) % STEPS.length]!
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={`${index + 1}. ${text.name}`}>
        <div className="mt-5 grid gap-5 border-l-4 border-gold pl-5 sm:grid-cols-2">
          <section>
            <h2 className="flex items-center gap-2 font-semibold">
              <Icon size={20} aria-hidden className="text-gold-deep" />
              {t.whatTitle}
            </h2>
            <p className="mt-1">{text.what}</p>
          </section>
          <section>
            <h2 className="font-semibold">{t.howTitle}</h2>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5">
              {text.how.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ol>
          </section>
        </div>
      </PageHeader>
      <div className="space-y-6">{children}</div>
      <div className="mt-12 border-t border-line pt-6 text-right">
        <LinkButton to={index === STEPS.length - 1 ? '/records' : next.to} look="outline">
          {index === STEPS.length - 1 ? ko.records.title : `${ko.common.next}: ${ko.steps[next.id].name}`}
          <ArrowRight size={20} aria-hidden />
        </LinkButton>
      </div>
    </div>
  )
}

export function LevelPicker() {
  const { level } = usePrefs()
  return <Choice label={ko.level.label} options={LEVELS} value={level} onChange={(v) => setPrefs({ level: v })} />
}

export function SaveButton({ onSave, look = 'primary' }: { onSave: () => Promise<unknown>; look?: 'primary' | 'outline' }) {
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const save = async () => {
    setState('saving')
    try {
      await onSave()
      setState('saved')
    } catch {
      setState('failed')
    }
  }
  return (
    <div className="space-y-3">
      <Button look={look} icon={state === 'saved' ? Check : Save} disabled={state === 'saving' || state === 'saved'} onClick={save}>
        <span aria-live="polite">{state === 'saved' ? ko.common.saved : ko.common.save}</span>
      </Button>
      {state === 'failed' && (
        <Note tone="stop" icon={CircleAlert} live>
          {ko.common.saveFailed}
        </Note>
      )}
    </div>
  )
}
