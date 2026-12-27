import type { SpeechMetrics } from '../lib/metrics'
import { ko } from '../i18n/ko'

const t = ko.practice.metrics
export function MetricChips({ metrics }: { metrics: SpeechMetrics }) {
  const items = [
    metrics.firstResponseSec !== null && [t.response, `${metrics.firstResponseSec}${t.sec}`],
    [t.words, `${metrics.words}${t.count}`],
    metrics.speakingSec > 0 && [t.pauses, `${metrics.pauseCount}${t.times}`],
    metrics.wpm !== null && [t.wpm, `${metrics.wpm}${t.count}`],
  ].filter((v): v is [string, string] => Array.isArray(v))
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-2">
      {items.map(([k, v]) => (
        <div key={k} className="flex items-baseline gap-2">
          <dt className="text-[0.95rem] text-soft">{k}</dt>
          <dd className="text-lg font-bold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
