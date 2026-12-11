import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Status, Tone } from '../lib/status'

const TONE: Record<Tone, string> = {
  positive: 'bg-positive/10 text-positive ring-positive/20',
  negative: 'bg-negative/10 text-negative ring-negative/20',
  caution: 'bg-caution/12 text-caution ring-caution/25',
  accent: 'bg-accent-wash text-accent-ink ring-accent/20',
  muted: 'bg-canvas text-muted ring-hairline',
}
const DOT: Record<Tone, string> = {
  positive: 'bg-positive',
  negative: 'bg-negative',
  caution: 'bg-caution',
  accent: 'bg-accent',
  muted: 'bg-faint',
}

export function Pill({ tone, children, live = false }: { tone: Tone; children: ReactNode; live?: boolean }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium ring-1 ring-inset ${TONE[tone]}`}>
      <span className="relative flex h-1.5 w-1.5">
        {live && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${DOT[tone]}`} />}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${DOT[tone]}`} />
      </span>
      {children}
    </span>
  )
}

export function StatusPill({ status }: { status: Status }) {
  return (
    <Pill tone={status.tone} live={status.key === 'running'}>
      {status.label}
    </Pill>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card overflow-hidden ${className}`}>{children}</div>
}

export function CardHeader({ title, aside, children }: { title: string; aside?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-hairline px-5 py-3.5">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {children && <p className="text-[13px] text-muted">{children}</p>}
      </div>
      {aside && <div className="text-[13px] text-muted">{aside}</div>}
    </div>
  )
}

export function PageHeader({ title, eyebrow, sub, actions }: { title: string; eyebrow?: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 text-[12.5px] font-medium text-muted">{eyebrow}</p>}
        <h1 className="display text-[34px] sm:text-[40px]">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'dark'
const BUTTON: Record<ButtonKind, string> = {
  primary: 'bg-accent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_6px_16px_-8px_var(--color-accent)] hover:bg-accent-ink',
  secondary: 'bg-surface text-ink ring-1 ring-inset ring-hairline shadow-card hover:bg-raised',
  ghost: 'text-soft hover:bg-hairline/60 hover:text-ink',
  dark: 'bg-ink text-canvas hover:opacity-90',
}
export const buttonClass = (kind: ButtonKind = 'secondary', size: 'sm' | 'md' = 'md') =>
  `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 ${
    size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-9 px-4 text-[14px]'
  } ${BUTTON[kind]}`

/** A number that glides from its previous value to the new one. */
export function Count({ value, format = (n) => n.toFixed(0) }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const start = from.current
    if (start === value) return
    const ms = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 700
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      const v = start + (value - start) * (1 - Math.pow(1 - k, 3))
      from.current = v
      setShown(v)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{format(shown)}</>
}

export function Kpi({ label, value, hint, tone, icon: Icon }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone; icon?: LucideIcon }) {
  const color = tone === 'positive' ? 'text-positive' : tone === 'negative' ? 'text-negative' : tone === 'caution' ? 'text-caution' : 'text-ink'
  return (
    <div className="card px-5 py-4">
      <p className="flex items-center justify-between gap-2 text-[13px] text-muted">
        {label}
        {Icon && (
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-canvas text-faint ring-1 ring-inset ring-hairline">
            <Icon size={14} strokeWidth={1.9} />
          </span>
        )}
      </p>
      <p className={`num mt-1.5 text-[30px] font-[720] leading-none tracking-[-0.04em] ${color}`}>
        {value ?? <span className="skeleton inline-block h-7 w-16 align-middle" />}
      </p>
      {hint && <p className="mt-2 text-[12.5px] text-muted">{hint}</p>}
    </div>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  const row = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState<'' | 'left' | 'right' | 'both'>('')
  const [ink, setInk] = useState({ x: 0, w: 0 })
  useEffect(() => {
    const place = () => {
      const tab = row.current?.querySelector<HTMLElement>('[aria-selected="true"]')
      if (tab) setInk({ x: tab.offsetLeft, w: tab.offsetWidth })
    }
    place()
    window.addEventListener('resize', place)
    document.fonts?.ready.then(place)
    return () => window.removeEventListener('resize', place)
  }, [value, tabs])
  useEffect(() => {
    const el = row.current
    if (!el) return
    const update = () => {
      const more = el.scrollWidth - el.clientWidth > 2
      const left = el.scrollLeft > 2
      const right = more && el.scrollLeft < el.scrollWidth - el.clientWidth - 2
      setEdge(left && right ? 'both' : left ? 'left' : right ? 'right' : '')
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [tabs.length])
  useEffect(() => {
    // Keeps the selected tab visible in the row without scrolling the page.
    const el = row.current
    const tab = el?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!el || !tab) return
    if (tab.offsetLeft < el.scrollLeft) el.scrollLeft = tab.offsetLeft - 24
    else if (tab.offsetLeft + tab.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollLeft = tab.offsetLeft + tab.offsetWidth - el.clientWidth + 24
  }, [value])

  const move = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = tabs[(i + step + tabs.length) % tabs.length]
    onChange(next.id)
    row.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus()
  }

  return (
    <div className="relative border-b border-hairline">
      <div ref={row} role="tablist" className={`no-scrollbar relative flex gap-1 overflow-x-auto ${edge ? `scroll-fade-${edge}` : ''}`}>
        <span
          aria-hidden="true"
          className="tab-ink pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-accent"
          style={{ width: ink.w, transform: `translateX(${ink.x}px)` }}
        />
        {tabs.map((t, i) => (
          <button
            key={t.id}
            role="tab"
            data-tab={t.id}
            aria-selected={value === t.id}
            tabIndex={value === t.id ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => move(e, i)}
            className={`relative flex h-11 shrink-0 items-center gap-2 whitespace-nowrap px-3 text-[14.5px] transition-colors ${
              value === t.id ? 'font-semibold text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={`num rounded-full px-1.5 text-[11px] font-semibold transition-colors ${
                  value === t.id ? 'bg-accent text-white' : 'bg-canvas text-muted ring-1 ring-inset ring-hairline'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 max-w-sm text-[13.5px] text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-hairline bg-raised px-1.5 py-px font-sans text-[11px] text-muted">{children}</kbd>
  )
}
