import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Check, ChevronRight, Copy, ExternalLink, type LucideIcon } from 'lucide-react'
import { ko } from '../i18n/ko'

const base = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2 text-center font-semibold transition-colors disabled:opacity-55'
const looks = {
  primary: 'bg-gold-bright text-ink hover:bg-[#e3aa18]',
  outline: 'border border-gold bg-paper text-ink hover:bg-gold-pale',
  quiet: 'px-3 text-gold-deep underline decoration-gold/50 underline-offset-4 hover:bg-gold-pale',
  danger: 'bg-stop text-white hover:bg-[#7f221b]',
}
export type Look = keyof typeof looks

export function Button({ look = 'primary', icon: Icon, className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look; icon?: LucideIcon }) {
  return (
    <button type="button" className={`${base} ${looks[look]} ${className}`} {...rest}>
      {Icon && <Icon size={20} aria-hidden className="shrink-0" />}
      {children}
    </button>
  )
}

export function LinkButton({ to, look = 'primary', icon: Icon, children, className = '' }: { to: string; look?: Look; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`${base} ${looks[look]} ${className}`}>
      {Icon && <Icon size={20} aria-hidden className="shrink-0" />}
      {children}
    </Link>
  )
}

export function External({ href, children, button }: { href: string; children: ReactNode; button?: boolean }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={button ? `${base} ${looks.outline}` : 'inline-flex items-center gap-1 text-gold-deep underline underline-offset-4'}>
      {children}
      <ExternalLink size={16} aria-label={ko.common.newWindow} className="shrink-0" />
    </a>
  )
}

export function PageHeader({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | ${ko.siteName}`
  }, [title])
  return (
    <header className="mb-8">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {lead && <p className="mt-3 max-w-2xl text-lg text-soft">{lead}</p>}
      {children}
    </header>
  )
}

export function Section({ title, sub, id, children, className = '' }: { title: string; sub?: string; id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`mt-14 ${className}`}>
      <h2 className="text-2xl">{title}</h2>
      {sub && <p className="mt-1 text-soft">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

const tones = { info: 'border-gold bg-gold-pale', ok: 'border-ok bg-ok-pale', warn: 'border-warn bg-warn-pale', stop: 'border-stop bg-stop-pale' }
export function Note({ tone = 'info', icon: Icon, live, children }: { tone?: keyof typeof tones; icon?: LucideIcon; live?: boolean; children: ReactNode }) {
  return (
    <div role={live ? (tone === 'stop' ? 'alert' : 'status') : undefined} className={`flex gap-3 rounded-xl border px-4 py-3 ${tones[tone]}`}>
      {Icon && <Icon size={22} aria-hidden className="mt-1 shrink-0" />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export function Empty({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className="card px-6 py-10 text-center">
      <h2 className="text-xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-soft">{desc}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  )
}

export function Table({ head, rows, caption }: { head: string[]; rows: ReactNode[][]; caption: string }) {
  return (
    <div className="card overflow-x-auto" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full min-w-[34rem] text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-gold-pale">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line align-top">
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="px-4 py-3 font-semibold">
                    {c}
                  </th>
                ) : (
                  <td key={j} className="px-4 py-3">
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CopyCommand({ command }: { command: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command)
      setState('ok')
      setTimeout(() => setState('idle'), 2000)
    } catch {
      setState('fail')
    }
  }
  return (
    <div>
      <div className="flex items-center gap-2 rounded-xl bg-ink py-1.5 pr-1.5 pl-4 text-cream">
        <code className="min-w-0 flex-1 overflow-x-auto py-2 text-[0.95rem] whitespace-nowrap" tabIndex={0}>
          {command}
        </code>
        <button type="button" onClick={copy} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-cream px-3 font-semibold text-ink hover:bg-gold-pale">
          {state === 'ok' ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          <span aria-live="polite">{state === 'ok' ? ko.common.copied : ko.common.copy}</span>
        </button>
      </div>
      {state === 'fail' && <p className="mt-1 text-stop">{ko.common.copyFailed}</p>}
    </div>
  )
}

export function Choice<T extends string | number>({ label, options, value, onChange, help }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; help?: string }) {
  const name = useId()
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      {help && <p className="text-[0.95rem] text-soft">{help}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-paper px-4 py-2 has-checked:border-gold has-checked:bg-gold-pale has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy"
          >
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} className="size-4 accent-gold-deep" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[88dvh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl bg-paper p-0 text-ink"
    >
      {open && (
        <div className="p-6 sm:p-8">
          <h2 id={id} className="text-2xl">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function Confirm({ open, title, desc, yes, onYes, onClose }: { open: boolean; title: string; desc?: string; yes: string; onYes: () => void; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      {desc && <p className="mt-3">{desc}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button look="outline" onClick={onClose}>
          {ko.common.cancel}
        </Button>
        <Button look="danger" onClick={onYes}>
          {yes}
        </Button>
      </div>
    </Dialog>
  )
}

export function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-1 font-semibold text-gold-deep underline decoration-gold/50 underline-offset-4 hover:decoration-2">
      {children}
      <ChevronRight size={18} aria-hidden />
    </Link>
  )
}
