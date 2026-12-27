import { useLayoutEffect, useRef, useState } from 'react'
import type { GrowthPoint } from '../lib/growth'
import { ko } from '../i18n/ko'
import { Table } from './ui'

const H = 260
const PAD = { left: 48, right: 24, top: 24, bottom: 36 }
const day = (at: number) => new Date(at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })

function niceMax(v: number): number {
  if (v <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 4, 5, 8, 10].map((n) => n * p).find((n) => n >= v)!
}

export function GrowthChart({ points, name }: { points: GrowthPoint[]; name: string }) {
  // 좁은 화면에서도 글자가 줄어들지 않도록 실제 너비에 맞춰 그린다.
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(720)
  useLayoutEffect(() => {
    const measure = () => setW(Math.max(280, box.current?.clientWidth || 720))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  const [active, setActive] = useState<number | null>(null)
  const max = niceMax(Math.max(...points.map((p) => p.value)))
  const x = (i: number) => PAD.left + (i * (W - PAD.left - PAD.right)) / Math.max(1, points.length - 1)
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom)
  const last = points.length - 1
  const shown = active ?? last
  const tip = points[shown]!
  const every = Math.ceil(points.length / Math.max(2, Math.floor(W / 85)))
  const move = (step: number) => setActive(Math.min(last, Math.max(0, shown + step)))
  return (
    <div ref={box} className="space-y-4">
      <p aria-live="polite" className="tabular-nums">
        <b className="text-2xl">{tip.value}</b>{' '}
        <span className="text-soft">
          {day(tip.at)} · {ko.kinds[tip.kind]}
        </span>
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        tabIndex={0}
        aria-label={`${name}: ${points.map((p) => `${day(p.at)} ${p.value}`).join(', ')}`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') move(-1)
          if (e.key === 'ArrowRight') move(1)
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const px = ((e.clientX - rect.left) / rect.width) * W
          setActive(Math.min(last, Math.max(0, Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * last))))
        }}
        onPointerLeave={() => setActive(null)}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(max * f)} y2={y(max * f)} stroke="var(--color-line)" />
            <text x={PAD.left - 10} y={y(max * f) + 5} textAnchor="end" fontSize="15" fill="var(--color-soft)">
              {max * f}
            </text>
          </g>
        ))}
        {active !== null && <line x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--color-gold)" />}
        <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} fill="none" stroke="var(--color-navy)" strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={p.id} cx={x(i)} cy={y(p.value)} r={i === shown ? 7 : 4.5} fill="var(--color-navy)" stroke="var(--color-paper)" strokeWidth="2" />
        ))}
        {points.map((p, i) =>
          i % every === 0 ? (
            <text key={p.id} x={x(i)} y={H - 8} textAnchor="middle" fontSize="15" fill="var(--color-soft)">
              {day(p.at)}
            </text>
          ) : null,
        )}
      </svg>
      <details>
        <summary className="min-h-11 content-center font-semibold">{ko.records.asTable}</summary>
        <Table caption={name} head={[ko.records.date, ko.records.kind, name]} rows={points.map((p) => [new Date(p.at).toLocaleString('ko-KR'), ko.kinds[p.kind], p.value])} />
      </details>
    </div>
  )
}
