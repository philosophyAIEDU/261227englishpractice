import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { ko } from '../i18n/ko'

export function useChecklist() {
  const [failed, setFailed] = useState(false)
  const rows = useLiveQuery(() => db.checklist.toArray().catch(() => []), [])
  const done = new Set(rows?.map((r) => r.id))
  const toggle = async (id: string, on: boolean) => {
    try {
      if (on) await db.checklist.put({ id, doneAt: Date.now() })
      else await db.checklist.delete(id)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }
  return { done, toggle, failed }
}

export function CheckRow({ id, text, done, toggle }: { id: string; text: string; done: boolean; toggle: (id: string, on: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-start gap-3 rounded-lg py-2">
      <input type="checkbox" className="mt-1 size-5 shrink-0 accent-gold-deep" checked={done} onChange={(e) => toggle(id, e.target.checked)} />
      <span className={done ? 'text-soft line-through decoration-gold' : ''}>{text}</span>
    </label>
  )
}

export function Checklist({ items }: { items: { id: string; text: string }[] }) {
  const { done, toggle, failed } = useChecklist()
  return (
    <div>
      {items.map((i) => (
        <CheckRow key={i.id} {...i} done={done.has(i.id)} toggle={toggle} />
      ))}
      {failed && (
        <p role="alert" className="text-stop">
          {ko.common.checklistFailed}
        </p>
      )}
    </div>
  )
}
