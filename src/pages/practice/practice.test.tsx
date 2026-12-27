import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { App } from '../../App'
import { STEPS } from '../../config/steps'
import { db, saveSession, wipeAll } from '../../db'
import { ko } from '../../i18n/ko'
import { resetPrefs, setPrefs } from '../../lib/prefs'

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeEach(async () => {
  await wipeAll()
  act(resetPrefs)
})

const feedback = {
  goodPoints: ['끝까지 말했어요'],
  items: [{ original: 'I very like it', better: 'I really like it.', reasonKo: 'really를 써요.', type: 'grammar' as const }],
  practiceExpressions: ['I really like...'],
  meaningConveyed: 'yes' as const,
}

describe('안내 오버레이', () => {
  it.each(STEPS)('$id 화면을 처음 열면 뜨고, 다시 보지 않기를 고르면 안 뜬다', async ({ id, to }) => {
    const user = userEvent.setup()
    const first = open(to)
    const dialog = screen.getByRole('dialog', { name: ko.steps[id].name })
    expect(within(dialog).getByText(ko.steps[id].what)).toBeInTheDocument()
    await user.click(within(dialog).getByLabelText(ko.help.dontShow))
    await user.click(within(dialog).getByRole('button', { name: ko.help.ok }))
    first.unmount()

    open(to)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ko.help.button }))
    expect(screen.getByRole('dialog', { name: ko.steps[id].name })).toBeInTheDocument()
  })
})

const quiet = () => act(() => setPrefs({ dismissedHelp: STEPS.map((s) => s.id) }))

describe('③ 문장 만들기', () => {
  it('힌트는 누르기 전에는 보이지 않고 한 단계씩 열린다', async () => {
    quiet()
    const user = userEvent.setup()
    open('/practice/make')
    const [one, two, three] = ko.practice.make.open as [string, string, string]
    expect(screen.queryByText('name · job / school · hobby')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: two })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: one }))
    expect(screen.getByText('name · job / school · hobby')).toBeInTheDocument()
    expect(screen.queryByText(/Hi, I'm Mina/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: two }))
    await user.click(screen.getByRole('button', { name: three }))
    expect(screen.getByText(/Hi, I'm Mina/)).toBeInTheDocument()
  })
  it('설정한 단계까지만 열 수 있다', async () => {
    quiet()
    act(() => setPrefs({ maxHint: 1 }))
    const user = userEvent.setup()
    open('/practice/make')
    await user.click(screen.getByRole('button', { name: ko.practice.make.open[0] }))
    expect(screen.queryByRole('button', { name: ko.practice.make.open[1] })).not.toBeInTheDocument()
  })
})

it('④ 로컬 AI가 없으면 설치를 안내한다', () => {
  quiet()
  open('/practice/talk')
  expect(screen.getByRole('heading', { name: ko.practice.talk.locked })).toBeInTheDocument()
})

describe('⑥ AI 없이 다시 말하기', () => {
  it('다시 말하기 전에는 피드백과 첫 시도를 보여 주지 않는다', async () => {
    quiet()
    const user = userEvent.setup()
    const id = await saveSession({ kind: 'talk', title: '호텔', transcript: 'I very like it', feedback })
    open(`/practice/again?session=${id}`)
    expect(await screen.findByText(ko.practice.again.covered)).toBeInTheDocument()
    expect(screen.queryByText('I really like it.')).not.toBeInTheDocument()
    expect(screen.queryByText('I very like it')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: ko.transcript.manual }))
    await user.type(screen.getByLabelText(ko.transcript.manualLabel), 'I really like this place')
    await user.click(screen.getByRole('button', { name: ko.transcript.manualDone }))
    expect(screen.getByText('I very like it')).toBeInTheDocument()
    expect(screen.queryByText('I really like it.')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: ko.practice.again.reveal }))
    expect(screen.getByText('I really like it.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ko.common.save }))
    await waitFor(async () => expect(await db.sessions.where('kind').equals('again').count()).toBe(1))
  })
})

it('⑤ 잘한 점을 고칠 점보다 먼저 보여 준다', async () => {
  quiet()
  const id = await saveSession({ kind: 'talk', title: '호텔', transcript: 'I very like it', feedback })
  open(`/practice/feedback?session=${id}`)
  const good = await screen.findByRole('heading', { name: ko.practice.feedback.good })
  const fix = screen.getByRole('heading', { name: ko.practice.feedback.fix(1) })
  expect(good.compareDocumentPosition(fix) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

it.each(['/practice/feedback', '/practice/again', '/records', '/records/cards'])('기록이 없어도 %s는 빈 화면이 아니다', async (path) => {
  quiet()
  open(path)
  const main = screen.getByRole('main')
  await waitFor(() => expect(within(main).getAllByRole('link').length).toBeGreaterThan(0))
  expect(await within(main).findByRole('heading', { level: 2, name: /아직|시작해/ })).toBeInTheDocument()
})
