import { ko } from '../i18n/ko'

export function LevelMeter({ level, elapsed, max }: { level: number; elapsed: number; max: number }) {
  return (
    <div className="flex items-center gap-4">
      <div role="meter" aria-label={ko.recorder.level} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)} className="h-3 flex-1 overflow-hidden rounded-full bg-line">
        <div className="h-full origin-left rounded-full bg-ok transition-transform duration-100" style={{ transform: `scaleX(${level})` }} />
      </div>
      <p className="text-[0.95rem] tabular-nums">{ko.recorder.time(Math.floor(elapsed), max)}</p>
    </div>
  )
}
