import { StepMap } from '../../components/StepMap'
import { LevelPicker } from '../../components/PracticeShell'
import { Choice, PageHeader, Section } from '../../components/ui'
import { VOICES } from '../../config/models'
import { ko } from '../../i18n/ko'
import { setPrefs, usePrefs } from '../../lib/prefs'

const t = ko.practice
export function PracticeHub() {
  const prefs = usePrefs()
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} />
      <StepMap />
      <Section title={t.settings} sub={t.settingsSub} id="settings">
        <div className="card space-y-7 p-5 sm:p-7">
          <LevelPicker />
          <Choice label={t.hint} value={prefs.maxHint} onChange={(maxHint) => setPrefs({ maxHint })} options={t.hints.map((label, i) => ({ value: i as 0 | 1 | 2 | 3, label }))} />
          <Choice label={t.voice} value={prefs.voice} onChange={(voice) => setPrefs({ voice })} options={VOICES.map((v) => ({ value: v.id, label: v.label }))} />
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" className="mt-1.5 size-5 shrink-0 accent-gold-deep" checked={prefs.autoStop} onChange={(e) => setPrefs({ autoStop: e.target.checked })} />
            <span>
              <span className="font-semibold">{t.auto}</span>
              <span className="block text-[0.95rem] text-soft">{t.autoDesc}</span>
            </span>
          </label>
        </div>
      </Section>
    </>
  )
}
