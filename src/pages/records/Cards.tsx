import { useId, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Eye, Mic, Plus, Trash2 } from 'lucide-react'
import { useSpeaker, type SpeakerHandle } from '../../ai/tts'
import { PlayButton } from '../../components/SpeedPlayer'
import { Button, Empty, LinkButton, Section } from '../../components/ui'
import { addCards, db } from '../../db'
import type { ReviewCard } from '../../db/types'
import { ko } from '../../i18n/ko'
import { isDue, review } from '../../lib/spacedRepetition'

const t = ko.records.cards
const speakable = (en: string) => en.replace(/\.{2,}|…/g, '').trim()

function Actions({ card, speaker }: { card: ReviewCard; speaker: SpeakerHandle }) {
  return (
    <>
      <PlayButton speaker={speaker} text={speakable(card.en)} />
      <LinkButton look="outline" icon={Mic} to={`/practice/shadow?say=${encodeURIComponent(speakable(card.en))}`}>
        {t.shadow}
      </LinkButton>
    </>
  )
}

function DueCard({ card, speaker }: { card: ReviewCard; speaker: SpeakerHandle }) {
  const [shown, setShown] = useState(false)
  const answer = async (remembered: boolean) => {
    speaker.stop()
    const now = Date.now()
    await db.cards.update(card.id, { ...review(card, remembered, now), reviewedAt: now })
  }
  return (
    <div className="card space-y-5 border-gold p-6 text-center sm:p-8">
      <p className="text-soft">{card.noteKo ? t.cue : t.cueNone}</p>
      <p className="text-xl">{card.noteKo ?? <span className="en tracking-wider">{card.en.split(/\s+/).map((w) => w[0]).join(' … ')} …</span>}</p>
      {shown ? (
        <>
          <p className="en text-2xl font-semibold" lang="en">
            {card.en}
          </p>
          <p>{t.say}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Actions card={card} speaker={speaker} />
          </div>
          <div className="flex flex-wrap justify-center gap-3 border-t border-line pt-5">
            <Button onClick={() => void answer(true)}>{t.know}</Button>
            <Button look="outline" onClick={() => void answer(false)}>
              {t.again}
            </Button>
          </div>
        </>
      ) : (
        <Button icon={Eye} onClick={() => setShown(true)}>
          {t.reveal}
        </Button>
      )}
    </div>
  )
}

function AddCard() {
  const id = useId()
  const [en, setEn] = useState('')
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  return (
    <form
      className="card grid gap-4 p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        void addCards([{ en, noteKo: note.trim() || undefined }])
          .then((n) => {
            setMessage(n ? t.added : t.exists)
            if (n) {
              setEn('')
              setNote('')
            }
          })
          .catch(() => setMessage(ko.common.saveFailed))
      }}
    >
      <label htmlFor={`${id}-en`}>
        <span className="font-semibold">{t.addEn}</span>
        <input id={`${id}-en`} lang="en" required maxLength={200} value={en} onChange={(e) => setEn(e.target.value)} className="en mt-1 min-h-12 w-full rounded-xl border border-gold bg-white px-3" />
      </label>
      <label htmlFor={`${id}-ko`}>
        <span className="font-semibold">{t.addKo}</span>
        <input id={`${id}-ko`} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 min-h-12 w-full rounded-xl border border-gold bg-white px-3" />
      </label>
      <div className="flex items-center gap-4">
        <Button type="submit" look="outline" icon={Plus}>
          {t.addBtn}
        </Button>
        <span role="status">{message}</span>
      </div>
    </form>
  )
}

export function Cards() {
  const speaker = useSpeaker()
  const cards = useLiveQuery(() => db.cards.orderBy('dueAt').toArray(), [])
  if (!cards) return null
  const now = Date.now()
  const due = cards.filter((c) => isDue(c, now))
  return (
    <div className="mx-auto max-w-3xl">
      {cards.length === 0 ? (
        <Empty title={t.empty} desc={t.emptyDesc}>
          <LinkButton to="/practice/make">{ko.practice.again.emptyCta}</LinkButton>
        </Empty>
      ) : (
        <>
          <h2 className="mb-4 text-2xl">
            {t.due} {due.length > 0 && <span className="tabular-nums">({due.length})</span>}
          </h2>
          {due[0] ? <DueCard key={due[0].id + due[0].dueAt} card={due[0]} speaker={speaker} /> : <p className="card p-6">{t.doneToday}</p>}
          <p className="mt-4 text-soft">{t.schedule}</p>
        </>
      )}
      <Section title={t.add}>
        <AddCard />
      </Section>
      {cards.length > 0 && (
        <Section title={`${t.all} (${cards.length})`}>
          <ul className="card divide-y divide-line">
            {cards.map((c) => (
              <li key={c.id} className="space-y-2 p-5">
                <p className="en text-xl" lang="en">
                  {c.en}
                </p>
                {c.noteKo && <p>{c.noteKo}</p>}
                <p className="text-[0.95rem] text-soft">{isDue(c, now) ? t.today : t.next(new Date(c.dueAt).toLocaleDateString('ko-KR'))}</p>
                <div className="flex flex-wrap gap-3">
                  <Actions card={c} speaker={speaker} />
                  <Button look="quiet" icon={Trash2} onClick={() => void db.cards.delete(c.id)}>
                    {t.del}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}
