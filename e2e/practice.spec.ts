import { expect, test, type Page } from '@playwright/test'

const closeHelp = (page: Page) => page.getByRole('dialog').getByRole('button').last().click()

async function speak(page: Page) {
  const mic = page.getByRole('button', { name: /누른 채로 말하기/ })
  await mic.focus()
  await page.keyboard.down('Space')
  await page.waitForTimeout(3500)
  await page.keyboard.up('Space')
}

test('설치 없이 바로 → 쉐도잉 1회 → 저장 → 내 기록', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => requests.push(r.url()))
  await page.goto('/')
  await page.getByRole('link', { name: /설치 없이 바로 해볼래요|쉐도잉부터 시작/ }).first().click()
  await expect(page).toHaveURL(/practice\/shadow/)
  await closeHelp(page)

  // 가짜 마이크로 실제 녹음까지 한다. 받아쓰기 모델은 받지 않고 직접 입력한다.
  await speak(page)
  await page.getByRole('button', { name: '받아쓰기 없이 직접 입력하기' }).click()
  await page.getByRole('textbox').fill('Nice meet you too')
  await page.getByRole('textbox').press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: /받아쓰기/ }).first()).toBeVisible()
  await expect(page.locator('main')).toContainText('too')
  await page.getByRole('button', { name: '오늘 기록 저장' }).click()
  await expect(page.getByRole('button', { name: /저장했어요/ })).toBeVisible()

  await page.getByRole('link', { name: '내 기록' }).first().click()
  const row = page.locator('main li', { hasText: 'Nice to meet you.' })
  await row.locator('summary').click()
  await expect(row).toContainText('Nice meet you too')
  await expect(row.getByRole('button', { name: /내 녹음/ })).toBeVisible()

  const outside = requests.filter((u) => /^(https?|wss?):/.test(u) && new URL(u).hostname !== 'localhost')
  expect(outside, '연습하는 동안 바깥으로 나간 요청').toEqual([])
})

test('첫날 녹음 → 새 주제 녹음 → 나란히 비교', async ({ page }) => {
  await page.goto('/records/compare')
  for (const [text, saved] of [
    ['Hello I am Mina', '첫날 녹음을 저장했어요'],
    ['My favorite place is a small library', '나란히'],
  ] as const) {
    await speak(page)
    await page.getByRole('button', { name: '받아쓰기 없이 직접 입력하기' }).click()
    await page.getByRole('textbox').fill(text)
    await page.getByRole('textbox').press('Tab')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: '오늘 기록 저장' }).click()
    await expect(page.getByRole('heading', { name: saved })).toBeVisible()
    await expect(page.locator('main')).toContainText(text)
    await page.reload()
  }
  await expect(page.getByRole('table')).toContainText('4')
  await expect(page.getByRole('button', { name: /내 녹음/ })).toHaveCount(2)
})

test('내보내기 → 모두 지우기 → 가져오기', async ({ page }) => {
  await page.goto('/records/cards')
  await page.locator('input[lang=en]').fill('Let me think about it.')
  await page.locator('form button[type=submit]').click()
  await expect(page.locator('main li', { hasText: 'Let me think about it.' })).toBeVisible()
  await page.goto('/records/data')
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('main section').nth(0).getByRole('button').click()])
  await page.locator('main section').nth(2).getByRole('button').click()
  await page.getByRole('dialog').getByRole('button').last().click()
  await expect(page.locator('main [role=status], main [role=alert], main [aria-live]').first()).toBeVisible()
  await page.goto('/records/cards')
  await expect(page.locator('main li', { hasText: 'Let me think' })).toHaveCount(0)
  await page.goto('/records/data')
  await page.locator('input[type=file]').setInputFiles(await file.path())
  await expect(page.locator('main')).toContainText('1')
  await page.goto('/records/cards')
  await expect(page.locator('main li', { hasText: 'Let me think about it.' })).toBeVisible()
})

test.describe('로컬 서버가 켜져 있을 때 (가짜 서버)', () => {
  test('역할극 → 피드백 → 카드 저장 → AI 없이 다시 말하기', async ({ page }) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    let chats = 0
    await page.route(/127\.0\.0\.1:8765/, async (route) => {
      const req = route.request()
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
      const path = new URL(req.url()).pathname
      const json = (body: unknown) => route.fulfill({ headers: cors, json: body })
      if (path === '/health') return json({ ok: true, version: '0', models: { stt: { state: 'ready', name: 's' }, chat: { state: 'ready', name: 'c' }, tts: { state: 'error', name: 't', detail: 'x' } } })
      if (path === '/stt') return json({ text: 'I very like this hotel' })
      if (path === '/chat') {
        const body = JSON.stringify(req.postDataJSON())
        chats++
        const feedback = JSON.stringify({ goodPoints: ['끝까지 말했어요'], items: [{ original: 'I very like this hotel', better: 'I really like this hotel.', reasonKo: 'really를 써요.', type: 'grammar' }], practiceExpressions: ['I really like...'], meaningConveyed: 'yes' })
        if (/"mode":"feedback"/.test(body)) return json({ content: feedback })
        return route.fulfill({ headers: { ...cors, 'content-type': 'text/plain' }, body: `Question ${chats}: how are you?` })
      }
      return route.fulfill({ status: 503, headers: cors, json: { detail: 'x' } })
    })
    await page.goto('/setup')
    await page.getByRole('button', { name: '연결 확인' }).click()
    await expect(page.getByRole('banner')).toContainText('로컬 AI 확인 필요')
    await page.getByRole('banner').getByRole('link', { name: '연습실' }).click()
    await page.locator('main a[href="/practice/talk"]').first().click()
    await closeHelp(page)
    await page.locator('main').getByRole('button').last().click()
    await expect(page.getByText(/Question 1/)).toBeVisible()
    await speak(page)
    await expect(page.getByText('I very like this hotel')).toBeVisible()
    await expect(page.getByText(/Question 2/)).toBeVisible()
    await page.getByRole('button', { name: '끝내고 피드백 받기' }).first().click()
    await expect(page).toHaveURL(/practice\/feedback/)
    if (await page.getByRole('dialog').isVisible().catch(() => false)) await closeHelp(page)
    await expect(page.getByText('I really like this hotel.')).toBeVisible()
    const url = page.url()
    await page.locator('main a[href*="/practice/again?session="]').first().click()
    await closeHelp(page).catch(() => {})
    await expect(page.getByText('I really like this hotel.')).toHaveCount(0)
    expect(url).toContain('session=')
    await page.goto('/records/cards')
    await expect(page.locator('main li', { hasText: 'I really like this hotel.' })).toBeVisible()
  })
})
