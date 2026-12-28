import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { CircleQuestionMark, Menu, ShieldCheck, X } from 'lucide-react'
import { ko } from '../i18n/ko'
import { STEPS } from '../config/steps'
import { getPrefs, setPrefs } from '../lib/prefs'
import { ConnectionBadge } from './ConnectionBadge'
import { Button, Dialog } from './ui'

const NAV = [
  ['/', ko.nav.home], ['/guide', ko.nav.guide], ['/how', ko.nav.how], ['/practice', ko.nav.practice], ['/records', ko.nav.records],
  ['/tips', ko.nav.tips], ['/series', ko.nav.series], ['/faq', ko.nav.faq],
] as const

interface HelpContent {
  key: string
  title: string
  intro?: string
  steps: readonly string[]
  /** 처음 열 때 저절로 뜨는 화면인지 */
  auto: boolean
}

export function helpFor(pathname: string): HelpContent {
  const step = STEPS.find((s) => s.to === pathname)
  if (step) {
    const t = ko.steps[step.id]
    return { key: step.id, title: t.name, intro: t.what, steps: t.how, auto: true }
  }
  const first = pathname.split('/')[1] || 'home'
  const pages = ko.help.pages
  const key = first in pages ? (first as keyof typeof pages) : 'other'
  return { key, ...pages[key], auto: false }
}

function Help() {
  const { pathname } = useLocation()
  const help = helpFor(pathname)
  const [open, setOpen] = useState(false)
  const [skip, setSkip] = useState(false)
  useEffect(() => {
    const seen = getPrefs().dismissedHelp.includes(help.key)
    setSkip(seen)
    setOpen(help.auto && !seen)
  }, [help.key, help.auto])
  const close = () => {
    setOpen(false)
    if (!help.auto) return
    const others = getPrefs().dismissedHelp.filter((k) => k !== help.key)
    setPrefs({ dismissedHelp: skip ? [...others, help.key] : others })
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-20 inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-full border border-gold bg-paper px-3 sm:px-4 font-semibold shadow-md hover:bg-gold-pale"
      >
        <CircleQuestionMark size={22} aria-hidden className="text-gold-deep" />
        <span className="max-sm:sr-only">{ko.help.button}</span>
      </button>
      <Dialog open={open} onClose={close} title={help.title}>
        {help.intro && <p className="mt-3">{help.intro}</p>}
        <ol className="mt-5 space-y-3">
          {help.steps.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-gold-pale font-bold text-gold-deep">
                {i + 1}
              </span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          {help.auto ? (
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" className="size-5 accent-gold-deep" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
              {ko.help.dontShow}
            </label>
          ) : (
            <span />
          )}
          <Button onClick={close}>{help.auto ? ko.help.ok : ko.common.close}</Button>
        </div>
      </Dialog>
    </>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  const main = useRef<HTMLElement>(null)
  const firstRender = useRef(true)
  useEffect(() => {
    setMenu(false)
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo(0, 0)
    // 화면 전체가 새로 열리지 않으므로, 스크린리더에 새 페이지로 왔다는 것을 알려야 한다.
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  const links = NAV.map(([to, label]) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex min-h-11 items-center rounded-lg px-3 whitespace-nowrap hover:bg-gold-pale ${isActive ? 'font-bold text-gold-deep underline decoration-gold decoration-2 underline-offset-8' : ''}`
      }
    >
      {label}
    </NavLink>
  ))

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-50 rounded-lg bg-paper px-4 py-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        {ko.nav.skip}
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-cream">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
          <Link to="/" className="mr-auto flex min-h-11 items-center gap-2.5 font-bold">
            <img src={`${import.meta.env.BASE_URL}logo.webp`} alt="" width={40} height={40} className="size-10 rounded-full" />
            <span className="whitespace-nowrap">{ko.siteName}</span>
          </Link>
          <nav aria-label={ko.nav.main} className="hidden items-center lg:flex">
            {links}
          </nav>
          <ConnectionBadge />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-lg hover:bg-gold-pale lg:hidden"
            aria-expanded={menu}
            aria-controls="mobile-menu"
            aria-label={ko.nav.menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
        {menu && (
          <nav id="mobile-menu" aria-label={ko.nav.main} className="grid grid-cols-2 gap-1 border-t border-line px-4 py-3 lg:hidden">
            {links}
          </nav>
        )}
      </header>
      <main id="main" ref={main} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-16 outline-none sm:pt-12">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-paper pt-8 pb-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 text-[0.95rem]">
          <p className="flex items-start gap-2 font-semibold">
            <ShieldCheck size={20} aria-hidden className="mt-1 shrink-0 text-ok" />
            {ko.footer.privacy}
          </p>
          <p className="text-soft">{ko.footer.made}</p>
          <p className="flex flex-wrap gap-x-5">
            {(
              [
                ['/cost', ko.footer.cost],
                ['/licenses', ko.footer.licenses],
                ['/lab', ko.footer.lab],
              ] as const
            ).map(([to, label]) => (
              <Link key={to} to={to} className="inline-flex min-h-11 items-center underline underline-offset-4">
                {label}
              </Link>
            ))}
          </p>
        </div>
      </footer>
      <Help />
    </div>
  )
}
