import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { shadowing } from '../content'
import { usePrefs } from '../lib/prefs'

/** 듣기에서 고른 문장(id)이나 복습 카드 표현(say)으로 바로 시작할 수 있다. */
export function useShadowingList() {
  const { level } = usePrefs()
  const [params, setParams] = useSearchParams()
  const say = params.get('say')?.slice(0, 200)
  const list = useMemo(() => shadowing.filter((s) => s.level === level), [level])
  const [position, setPosition] = useState(0)
  const linked = list.findIndex((s) => s.id === params.get('id'))
  const index = linked >= 0 ? linked : position % list.length
  const item = say ? { id: 'card', en: say, ko: '' } : list[index]!
  const move = (i: number) => {
    setPosition(i)
    if (params.size) setParams({}, { replace: true })
  }
  return { item, index, total: list.length, move }
}
