import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ko } from '../i18n/ko'
import { Button } from './ui'

export function ItemPager({ index, total, onMove }: { index: number; total: number; onMove: (i: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Button look="quiet" icon={ChevronLeft} onClick={() => onMove((index - 1 + total) % total)}>
        {ko.common.prev}
      </Button>
      <p className="text-soft tabular-nums">{ko.practice.of(index + 1, total)}</p>
      <Button look="quiet" onClick={() => onMove((index + 1) % total)}>
        {ko.common.nextItem}
        <ChevronRight size={20} aria-hidden />
      </Button>
    </div>
  )
}
