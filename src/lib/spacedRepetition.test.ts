import { isDue, newSchedule, review } from './spacedRepetition'

const at = (d: number, h = 23) => new Date(2027, 0, d, h).getTime()
const midnight = (d: number) => at(d, 0)

describe('간격 반복', () => {
  it('1 → 3 → 7 → 14일로 늘고 14일에서 머문다', () => {
    let card = newSchedule(at(1))
    expect(card.dueAt).toBe(midnight(2))
    card = review(card, true, at(2))
    expect(card.dueAt).toBe(midnight(5))
    card = review(card, true, at(5))
    expect(card.dueAt).toBe(midnight(12))
    card = review(card, true, at(12))
    expect(card.dueAt).toBe(midnight(26))
    expect(review(card, true, at(26)).stage).toBe(3)
  })
  it('어려웠으면 다음 날 다시 나온다', () => {
    expect(review({ stage: 3, dueAt: 0 }, false, at(10))).toEqual({ stage: 0, dueAt: midnight(11) })
  })
  it('밤늦게 저장해도 다음 날 아침에 복습할 수 있다', () => {
    const card = newSchedule(at(1, 23))
    expect(isDue(card, at(1, 23))).toBe(false)
    expect(isDue(card, at(2, 7))).toBe(true)
  })
})
