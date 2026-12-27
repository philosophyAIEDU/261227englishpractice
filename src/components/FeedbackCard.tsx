import { Pencil, Repeat2, ThumbsUp } from 'lucide-react'
import type { SpeakerHandle } from '../ai/tts'
import type { SessionFeedback } from '../prompts/feedback'
import { ko } from '../i18n/ko'
import { PlayButton } from './SpeedPlayer'

const t = ko.practice.feedback

export function FeedbackCard({ feedback, speaker }: { feedback: SessionFeedback; speaker: SpeakerHandle }) {
  return (
    <div className="space-y-6">
      {/* 고칠 점보다 잘한 점을 먼저 읽게 한다. */}
      <section className="rounded-2xl border border-ok bg-ok-pale p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl">
          <ThumbsUp size={22} aria-hidden className="text-ok" />
          {t.good}
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-6">
          {feedback.goodPoints.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      </section>
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl">
          <Pencil size={22} aria-hidden className="text-gold-deep" />
          {feedback.items.length ? t.fix(feedback.items.length) : t.nofix}
        </h2>
        <ol className="divide-y divide-line">
          {feedback.items.map((i) => (
            <li key={i.original + i.better} className="space-y-2 py-5 last:pb-0">
              <p>
                <span className="block text-[0.95rem] text-soft">{t.mine}</span>
                <span className="en text-lg" lang="en">
                  {i.original}
                </span>
              </p>
              <p>
                <span className="block text-[0.95rem] text-soft">{t.better}</span>
                <span className="en text-xl font-semibold" lang="en">
                  {i.better}
                </span>
              </p>
              <p>
                <b>{t.why}</b> {i.reasonKo} <span className="ml-1 rounded-md bg-gold-pale px-2 py-0.5 text-[0.9rem] whitespace-nowrap">{t.types[i.type]}</span>
              </p>
              <PlayButton speaker={speaker} text={i.better} />
            </li>
          ))}
        </ol>
      </section>
      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-xl">
          <Repeat2 size={22} aria-hidden className="text-gold-deep" />
          {t.expressions}
        </h2>
        <ul className="mt-3 space-y-3">
          {feedback.practiceExpressions.map((x) => (
            <li key={x} className="flex flex-wrap items-center justify-between gap-3">
              <span className="en text-lg" lang="en">
                {x}
              </span>
              <PlayButton speaker={speaker} text={x.replace(/\.{2,}|…/g, '')} />
            </li>
          ))}
        </ul>
      </section>
      <p className="text-[0.95rem] text-soft">
        {t.aiNote} {t.reasonStt}
      </p>
    </div>
  )
}
