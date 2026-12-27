import { useEffect, useState } from 'react'
import { Eye, EyeOff, RotateCcw } from 'lucide-react'
import { useSpeaker } from '../../ai/tts'
import { AttemptPanel, MyRecording, useAttempt } from '../../components/Attempt'
import { ItemPager } from '../../components/ItemPager'
import { LevelPicker, PracticeShell, SaveButton } from '../../components/PracticeShell'
import { PlayButton, SpeedPlayer } from '../../components/SpeedPlayer'
import { TranscriptDiff } from '../../components/TranscriptDiff'
import { Button } from '../../components/ui'
import { saveSession } from '../../db'
import { useShadowingList } from '../../hooks/useShadowingList'
import { ko } from '../../i18n/ko'

const t = ko.practice
export function Shadow() {
  const { item, index, total, move } = useShadowingList()
  const speaker = useSpeaker()
  const attempt = useAttempt()
  const [hidden, setHidden] = useState(false)
  const { reset } = attempt
  useEffect(reset, [item.id, item.en, reset])
  const { value } = attempt
  return (
    <PracticeShell step="shadow">
      <LevelPicker />
      <section className="card space-y-5 p-5 sm:p-7">
        <ItemPager
          index={index}
          total={total}
          onMove={(i) => {
            speaker.stop()
            move(i)
          }}
        />
        <div className="grid min-h-24 content-center text-center" aria-live="polite">
          {hidden && !value ? (
            <p className="text-soft">{t.hidden}</p>
          ) : (
            <>
              <p className="en text-2xl leading-relaxed" lang="en">
                {item.en}
              </p>
              <p className="mt-1 text-soft">{item.ko}</p>
            </>
          )}
        </div>
        <SpeedPlayer speaker={speaker} text={item.en} />
        <Button look="outline" icon={hidden ? Eye : EyeOff} aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
          {hidden ? t.showText : t.hideText}
        </Button>
      </section>
      <AttemptPanel attempt={attempt} speaker={speaker} maxSec={30} />
      {value && (
        <section className="card space-y-5 p-5 sm:p-7" aria-live="polite">
          <h2 className="text-xl">{ko.transcript.title}</h2>
          <TranscriptDiff reference={item.en} spoken={value.transcript} />
          <div className="flex flex-wrap gap-3">
            {value.recording && <MyRecording speaker={speaker} blob={value.recording.blob} />}
            <PlayButton speaker={speaker} text={item.en} label={ko.transcript.original} />
            <Button look="outline" icon={RotateCcw} onClick={reset}>
              {ko.recorder.redo}
            </Button>
          </div>
          <p className="rounded-xl bg-gold-pale px-4 py-3 text-[0.95rem]">{ko.transcript.notice}</p>
          <SaveButton
            onSave={() =>
              saveSession({ kind: 'shadow', title: item.en, reference: item.en, transcript: value.transcript, metrics: value.metrics }, value.recording ? [value.recording.blob] : [])
            }
          />
        </section>
      )}
    </PracticeShell>
  )
}
