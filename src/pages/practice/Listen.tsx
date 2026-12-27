import { useState } from 'react'
import { Eye, EyeOff, Languages, Mic } from 'lucide-react'
import { useBrowserModel } from '../../ai/browserModels'
import { useSpeaker } from '../../ai/tts'
import { ItemPager } from '../../components/ItemPager'
import { ModelGate } from '../../components/ModelGate'
import { LevelPicker, PracticeShell, SaveButton } from '../../components/PracticeShell'
import { SpeedPlayer } from '../../components/SpeedPlayer'
import { Button, LinkButton } from '../../components/ui'
import { saveSession } from '../../db'
import { useShadowingList } from '../../hooks/useShadowingList'
import { ko } from '../../i18n/ko'

const t = ko.practice
export function Listen() {
  const { item, index, total, move } = useShadowingList()
  const speaker = useSpeaker()
  const ttsModel = useBrowserModel('tts')
  const [hidden, setHidden] = useState(false)
  const [meaning, setMeaning] = useState(false)
  return (
    <PracticeShell step="listen">
      <LevelPicker />
      <section className="card space-y-5 p-5 sm:p-7">
        <ItemPager
          index={index}
          total={total}
          onMove={(i) => {
            speaker.stop()
            setMeaning(false)
            move(i)
          }}
        />
        <div className="grid min-h-32 content-center" aria-live="polite">
          {hidden ? (
            <p className="text-center text-soft">{t.hidden}</p>
          ) : (
            <p className="en text-center text-2xl leading-relaxed" lang="en">
              {item.en}
            </p>
          )}
          {meaning && <p className="mt-2 text-center">{item.ko}</p>}
        </div>
        <SpeedPlayer speaker={speaker} text={item.en} />
        <div className="flex flex-wrap gap-3">
          <Button look="outline" icon={hidden ? Eye : EyeOff} aria-pressed={hidden} onClick={() => setHidden(!hidden)}>
            {hidden ? t.showText : t.hideText}
          </Button>
          <Button look="outline" icon={Languages} aria-pressed={meaning} onClick={() => setMeaning(!meaning)}>
            {meaning ? t.hideKo : t.showKo}
          </Button>
          <LinkButton look="outline" icon={Mic} to={`/practice/shadow?id=${item.id}`}>
            {t.goShadow}
          </LinkButton>
        </div>
      </section>
      <SaveButton key={item.id} onSave={() => saveSession({ kind: 'listen', title: item.en, transcript: '' })} />
      {speaker.engine === 'system' ? <ModelGate model="tts" /> : ttsModel.state === 'ready' && <p className="text-soft">{ko.models.ttsReady}</p>}
    </PracticeShell>
  )
}
