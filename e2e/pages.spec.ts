import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const PATHS = [
  '/', '/guide', '/how', '/setup', '/practice', '/practice/listen', '/practice/shadow', '/practice/make', '/practice/talk', '/practice/feedback', '/practice/again',
  '/records', '/records/cards', '/records/compare', '/records/data', '/tips', '/tips/reading-growth', '/series', '/series/1', '/faq', '/cost', '/licenses', '/lab', '/no-such-page',
]

for (const path of PATHS)
  test(`${path} — 넘침 없음 · 접근성 · 오류 없음`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await page.goto(path)
    await expect(page.locator('main h1')).toBeVisible()
    const dialog = page.getByRole('dialog')
    if (await dialog.isVisible()) await dialog.getByRole('button').last().click()
    const { over, small, tiny } = await page.evaluate(() => {
      const shown = (e: Element) => e.getClientRects().length > 0
      return {
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        small: Array.from(document.querySelectorAll('button')).filter((b) => shown(b) && b.getBoundingClientRect().height < 43.5).map((b) => b.textContent),
        tiny: parseFloat(getComputedStyle(document.body).fontSize),
      }
    })
    expect(over).toBeLessThanOrEqual(0)
    expect(small).toEqual([])
    expect(tiny).toBeGreaterThanOrEqual(17)
    const axe = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
    expect(errors).toEqual([])
  })
