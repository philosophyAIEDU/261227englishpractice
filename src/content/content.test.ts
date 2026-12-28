import { STEPS } from '../config/steps'
import { ko } from '../i18n/ko'
import { challenges, faq, series, shadowing, situations, tips } from '.'
import { checkContent, validateAllContent } from './validate'

const routes = new Set([
  '/', '/guide', '/how', '/setup', '/practice', '/records', '/records/cards', '/records/compare', '/records/data', '/tips', '/series', '/faq', '/cost', '/licenses', '/lab',
  ...STEPS.map((s) => s.to), ...tips.map((t) => `/tips/${t.slug}`), ...series.map((e) => `/series/${e.episode}`),
])

it('모든 콘텐츠 파일이 형식에 맞는다', () => {
  expect(() => validateAllContent()).not.toThrow()
})
it('사이트 안 링크가 모두 실제 화면으로 간다', () => {
  const links = [
    ...series.flatMap((e) => e.features.map((f) => f.to)), ...faq.flatMap((f) => (f.link ? [f.link.to] : [])), ...tips.map((t) => t.cta.to),
    ...ko.home.paths.map((p) => p.to), ...Object.values(ko.home.routines).flatMap((r) => r.map((x) => x.to)),
  ]
  expect(links.filter((l) => !routes.has(l))).toEqual([])
})
it('초기 콘텐츠 분량을 채운다', () => {
  expect(situations.length).toBeGreaterThanOrEqual(8)
  expect(challenges.length).toBeGreaterThanOrEqual(15)
  for (const level of ['beginner', 'intermediate', 'advanced']) {
    expect(shadowing.filter((s) => s.level === level).length).toBeGreaterThanOrEqual(20)
    expect(challenges.some((c) => c.level === level)).toBe(true)
  }
  expect(series.map((e) => e.episode)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
})
it('잘못된 곳을 파일과 위치로 알려 준다', () => {
  expect(checkContent('shadowing.json', '[{"id":"a","level":"easy","en":"Hi","ko":"안녕"}]')[0]).toMatch(/shadowing\.json → 0 → level/)
  expect(checkContent('shadowing.json', '[,]')[0]).toMatch(/JSON 문법/)
  expect(checkContent('pricing-example.json', '{"checkedAt":"","note":"","items":[{"name":"a","price":"1","unit":"분","url":"https://a.com"}],"officialLinks":[]}')[0]).toMatch(/확인 날짜/)
})
it('10분 루틴은 10분이다', () => {
  for (const r of Object.values(ko.home.routines)) expect(r.reduce((n, x) => n + x.min, 0)).toBe(10)
})
