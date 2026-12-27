import { Link } from 'react-router'
import { Bot, User } from 'lucide-react'
import { STEPS, type Speaker } from '../config/steps'
import { ko } from '../i18n/ko'
import { STEP_ICONS } from './icons'

export function SpeakerTag({ speaker }: { speaker: Speaker }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[0.9rem] font-semibold whitespace-nowrap ${speaker === 'ai' ? 'bg-gold-pale text-gold-deep' : 'bg-navy-pale text-navy'}`}>
      <span className="sr-only">{ko.speaker.label}: </span>
      {speaker !== 'ai' && <User size={15} aria-hidden />}
      {speaker !== 'me' && <Bot size={15} aria-hidden />}
      {ko.speaker[speaker]}
    </span>
  )
}

/** 넓은 화면에서는 왼쪽에서 오른쪽으로 갈수록 높아져 날개처럼 보인다. */
export function StepMap() {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:gap-2">
      {STEPS.map((s, i) => {
        const Icon = STEP_ICONS[s.id]
        const t = ko.steps[s.id]
        return (
          <li key={s.id} className="flex lg:mt-(--rise)" style={{ '--rise': `${(5 - i) * 16}px` } as React.CSSProperties}>
            <Link to={s.to} className={`card group flex w-full flex-col gap-2 border-t-[6px] p-4 hover:bg-gold-pale ${s.speaker === 'ai' ? 'border-t-gold' : 'border-t-navy'}`}>
              <span className="flex items-center justify-between">
                <Icon size={26} aria-hidden className={s.speaker === 'ai' ? 'text-gold-deep' : 'text-navy'} />
                <SpeakerTag speaker={s.speaker} />
              </span>
              <span className="text-lg leading-snug font-bold">
                {i + 1}. {t.name}
              </span>
              <span className="text-[0.95rem] leading-relaxed">{t.short}</span>
              <span className="mt-auto pt-1 text-[0.95rem] font-semibold text-gold-deep underline decoration-gold/50 underline-offset-4">{s.needsLocal ? ko.common.localAi : ko.common.noInstall}</span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
