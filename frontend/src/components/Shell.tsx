import {
  ArrowUpRight,
  BarChart3,
  FilePlus2,
  Files,
  Inbox,
  Keyboard,
  LayoutDashboard,
  Loader2,
  Menu,
  Moon,
  Search,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getSamples, startAudit } from '../lib/api'
import { recordVisit, useAudits, useDialogFocus, useHealth, useTheme } from '../lib/hooks'
import { ToastProvider, useToast } from '../lib/toast'
import { auditStatus } from '../lib/status'
import { pct } from '../lib/format'
import { Kbd, StatusPill, buttonClass } from './ui'
import { Brand } from './Logo'
import type { AuditSummary, Sample } from '../types'

export interface Action {
  id: string
  label: string
  hint: string
  run: () => void
}

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badge?: number
}

function SideLink({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `group relative flex h-10 items-center gap-3 rounded-control px-3 text-[14.5px] transition-colors ${
          isActive
            ? 'bg-white/[0.09] font-medium text-white before:absolute before:-left-3 before:top-2 before:h-6 before:w-[3px] before:rounded-r-full before:bg-[#8b76ff]'
            : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
        }`
      }
    >
      <Icon size={17} strokeWidth={1.8} className="shrink-0 opacity-90" />
      <span className="flex-1">{item.label}</span>
      {item.badge ? (
        <span className="num rounded-full bg-[#f0a83a] px-1.5 text-[11px] font-bold leading-[18px] text-[#16122a]" aria-label={`${item.badge} waiting`}>
          {item.badge}
        </span>
      ) : null}
    </NavLink>
  )
}

interface PaletteItem {
  id: string
  label: string
  hint: string
  group: string
  to?: string
  run?: () => void
}

/** Ctrl+K: jump to a page or to any audit by applicant. */
function Palette({ open, onClose, audits, actions }: { open: boolean; onClose: () => void; audits: AuditSummary[]; actions: Action[] }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [index, setIndex] = useState(0)
  const box = useDialogFocus<HTMLDivElement>(open)

  useEffect(() => {
    if (open) {
      setQ('')
      setIndex(0)
    }
  }, [open])

  const items = useMemo(() => {
    const pages: PaletteItem[] = [
      { id: 'p-dash', label: 'Dashboard', hint: 'D', to: '/app', group: 'Pages' },
      { id: 'p-new', label: 'New audit', hint: 'N', to: '/app/new', group: 'Pages' },
      { id: 'p-audits', label: 'All audits', hint: 'A', to: '/app/audits', group: 'Pages' },
      { id: 'p-review', label: 'Review inbox', hint: 'R', to: '/app/review', group: 'Pages' },
      { id: 'p-model', label: 'Model and fairness', hint: '', to: '/app/model', group: 'Pages' },
      { id: 'p-home', label: 'Product page', hint: '', to: '/', group: 'Pages' },
    ]
    const files: PaletteItem[] = audits.map((a) => ({
      id: a.run_id,
      label: `Applicant ${a.applicant_id}`,
      hint: `${auditStatus(a).label}${a.default_probability !== null ? `, risk ${pct(a.default_probability)}` : ''}`,
      to: `/app/audit/${a.run_id}`,
      group: 'Audits',
    }))
    const acts: PaletteItem[] = actions.map((a) => ({ ...a, group: 'Actions' }))
    const s = q.trim().toLowerCase()
    const all = s ? [...files, ...acts, ...pages] : [...pages, ...acts, ...files]
    return (s ? all.filter((i) => `${i.label} ${i.hint}`.toLowerCase().includes(s)) : all).slice(0, 10)
  }, [q, audits, actions])

  if (!open) return null
  const go = (i: PaletteItem) => {
    onClose()
    if (i.run) i.run()
    else if (i.to) navigate(i.to)
  }
  return (
    <div className="fade-in fixed inset-0 z-50 flex items-start justify-center bg-night/40 px-4 pt-[12vh] backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="settle w-full max-w-lg overflow-hidden rounded-panel border border-hairline bg-surface shadow-lift"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4">
          <Search size={16} className="text-muted" />
          <input
            data-autofocus
            value={q}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[index] ? `palette-${items[index].id}` : undefined}
            aria-label="Search an applicant, a page or an action"
            onChange={(e) => {
              setQ(e.target.value)
              setIndex(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setIndex((i) => Math.min(items.length - 1, i + 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setIndex((i) => Math.max(0, i - 1))
              }
              if (e.key === 'Enter' && items[index]) go(items[index])
            }}
            placeholder="Search an applicant, a page or an action"
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <button onClick={onClose} className="hidden sm:block" aria-label="Close the search" tabIndex={-1}>
            <Kbd>Esc</Kbd>
          </button>
        </div>
        <ul id="palette-list" role="listbox" aria-label="Results" className="max-h-[min(22rem,60vh)] overflow-y-auto p-1.5">
          {items.length === 0 && <li className="px-3 py-6 text-center text-[13.5px] text-muted">Nothing matches "{q}".</li>}
          {items.map((i, k) => (
            <li key={i.id} role="presentation">
              {(k === 0 || items[k - 1].group !== i.group) && <p className="px-3 pb-1 pt-2 text-[11.5px] font-medium text-faint">{i.group}</p>}
              <button
                id={`palette-${i.id}`}
                role="option"
                aria-selected={k === index}
                tabIndex={-1}
                onMouseEnter={() => setIndex(k)}
                onClick={() => go(i)}
                className={`flex w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-[14px] ${
                  k === index ? 'bg-accent-wash text-ink' : 'text-soft'
                }`}
              >
                <span className="truncate">{i.label}</span>
                {i.hint && <span className="shrink-0 text-[12.5px] text-muted">{i.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="hidden items-center gap-3 border-t border-hairline px-4 py-2 text-[11.5px] text-faint sm:flex">
          <span className="flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> move
          </span>
          <span className="flex items-center gap-1">
            <Kbd>Enter</Kbd> open
          </span>
        </div>
      </div>
    </div>
  )
}

const SHORTCUTS: [string, string][] = [
  ['Ctrl K', 'Search applicants, pages and actions'],
  ['N', 'New audit'],
  ['D', 'Dashboard'],
  ['A', 'All audits'],
  ['R', 'Review inbox'],
  ['T', 'Light or dark mode'],
  ['J / K', 'Next or previous audit'],
  ['Space', 'Preview the audit (in a list)'],
  ['/', 'Filter the list'],
  ['?', 'This list'],
]

function Shortcuts({ onClose }: { onClose: () => void }) {
  const box = useDialogFocus<HTMLDivElement>(true)
  return (
    <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-night/40 px-4 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="settle w-full max-w-sm rounded-panel border border-hairline bg-surface p-5 shadow-lift"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div className="flex items-center justify-between">
          <h2 id="shortcuts-title" className="text-[15px] font-semibold">
            Keyboard shortcuts
          </h2>
          <button onClick={onClose} className={buttonClass('ghost', 'sm')} aria-label="Close">
            <X size={15} />
          </button>
        </div>
        <ul className="mt-2 divide-y divide-hairline">
          {SHORTCUTS.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between py-2 text-[13.5px]">
              <span className="text-soft">{v}</span>
              <Kbd>{k}</Kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Notifies when an audit finishes or waits for a reviewer, wherever the user is in the console. */
function useAuditNotifications(audits: AuditSummary[] | null) {
  const toast = useToast()
  const seen = useRef<Map<string, string> | null>(null)
  useEffect(() => {
    if (!audits) return
    const now = new Map(audits.map((a) => [a.run_id, auditStatus(a).key]))
    if (seen.current) {
      for (const a of audits) {
        const before = seen.current.get(a.run_id)
        const after = now.get(a.run_id)
        if (before !== 'running' || after === 'running') continue
        const to = `/app/audit/${a.run_id}`
        if (after === 'review') toast({ tone: 'caution', title: `${a.applicant_id} needs a reviewer`, body: 'The agents escalated the file.', to })
        else if (after === 'approved') toast({ tone: 'positive', title: `${a.applicant_id} approved`, body: 'Audit closed by the agents.', to })
        else if (after === 'refused')
          toast({
            tone: 'negative',
            title: `${a.applicant_id} refused`,
            body: a.paths > 0 ? `${a.paths} verified way${a.paths > 1 ? 's' : ''} to approval found.` : 'No verified way to approval.',
            to,
          })
        else if (after === 'error') toast({ tone: 'negative', title: `${a.applicant_id}: the audit stopped on an error`, to })
      }
    }
    seen.current = now
  }, [audits, toast])
}

export function Shell() {
  return (
    <ToastProvider>
      <Console />
    </ToastProvider>
  )
}

/** Shown when the API does not answer: on the free host it sleeps when idle and takes a moment to wake. */
function ApiDown() {
  return (
    <div role="status" className="mx-auto mt-4 max-w-[1240px] px-4 sm:px-6">
      <div className="flex items-start gap-3 rounded-panel border border-caution/30 bg-caution/[0.07] px-4 py-3 text-[13.5px]">
        <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin text-caution" />
        <div>
          <p className="font-medium text-ink">Connecting to the audit service</p>
          <p className="text-soft">
            The server sleeps when nobody uses it and can take up to a minute to wake. This page reconnects on its own.
            {import.meta.env.DEV && (
              <span className="mt-1 block font-mono text-[12px] text-muted">Local: start it from backend/ with uvicorn app.main:app --reload</span>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

/** Faint engraved waves at the foot of the sidebar, the brand's security-paper motif. */
function SpineLines() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-64 w-full" viewBox="0 0 256 256" preserveAspectRatio="none">
      {Array.from({ length: 14 }, (_, i) => {
        const y = 120 + i * 9
        return (
          <path
            key={i}
            d={`M0 ${y} C 64 ${y - 26 + i}, 96 ${y + 24 - i}, 160 ${y} S 232 ${y - 18}, 256 ${y - 4}`}
            fill="none"
            stroke="#8b76ff"
            strokeOpacity={0.05 + i * 0.006}
            strokeWidth="1"
          />
        )
      })}
    </svg>
  )
}

function Console() {
  const [theme, toggleTheme] = useTheme()
  const { health, down } = useHealth()
  const { audits } = useAudits()
  const [palette, setPalette] = useState(false)
  const [help, setHelp] = useState(false)
  const [menu, setMenu] = useState(false)
  const [samples, setSamples] = useState<Sample[]>([])
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const drawer = useDialogFocus<HTMLElement>(menu)
  useAuditNotifications(audits)

  useEffect(() => {
    getSamples().then(setSamples).catch(() => {})
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
        return
      }
      const el = e.target as HTMLElement
      if (e.key === 'Escape') {
        setHelp(false)
        setMenu(false)
      }
      if (e.ctrlKey || e.metaKey || e.altKey || el.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      const go: Record<string, string> = { n: '/app/new', d: '/app', a: '/app/audits', r: '/app/review' }
      if (go[e.key.toLowerCase()]) navigate(go[e.key.toLowerCase()])
      else if (e.key.toLowerCase() === 't') toggleTheme()
      else if (e.key === '?') setHelp((h) => !h)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate, toggleTheme])

  const actions: Action[] = useMemo(
    () => [
      ...samples.map((s) => ({
        id: `run-${s.tag}`,
        label: `Run: ${s.title}`,
        hint: s.application.applicant_id,
        run: () =>
          startAudit(s.application)
            .then((id) => navigate(`/app/audit/${id}`))
            .catch((err) => toast({ tone: 'negative', title: 'The audit could not start', body: err instanceof Error ? err.message : 'The API did not answer.' })),
      })),
      { id: 'theme', label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', hint: 'T', run: toggleTheme },
      { id: 'keys', label: 'Keyboard shortcuts', hint: '?', run: () => setHelp(true) },
    ],
    [samples, theme, toggleTheme, navigate, toast],
  )
  useEffect(() => {
    setMenu(false)
    recordVisit(location.pathname)
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  const waiting = audits?.filter((a) => a.status === 'awaiting_review').length ?? 0
  const running = audits?.filter((a) => !a.done).length ?? 0
  const nav: NavItem[] = [
    { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/app/audits', label: 'Audits', icon: Files },
    { to: '/app/review', label: 'Review inbox', icon: Inbox, badge: waiting },
    { to: '/app/model', label: 'Model and fairness', icon: BarChart3 },
  ]
  // One fade per section of the console; moving from case to case does not replay it.
  const section = location.pathname.split('/').slice(0, 3).join('/')

  const sidebar = (
    <div className="relative flex h-full flex-col gap-6 overflow-hidden px-3 py-5">
      <SpineLines />
      <div className="relative flex items-center justify-between px-2 pt-1">
        <Link to="/" aria-label="AgentForge, product page">
          <Brand inverted sub="Credit audit console" />
        </Link>
        {menu && (
          <button onClick={() => setMenu(false)} className="flex h-8 w-8 items-center justify-center rounded-control text-white/70 hover:bg-white/10 lg:hidden" aria-label="Close the menu">
            <X size={16} />
          </button>
        )}
      </div>
      <Link to="/app/new" className={`${buttonClass('primary')} relative mx-0.5 h-10`}>
        <FilePlus2 size={15} strokeWidth={2} /> New audit
      </Link>
      <nav className="relative space-y-1" aria-label="Console">
        {nav.map((n) => (
          <SideLink key={n.to} item={n} />
        ))}
      </nav>
      <div className="relative mt-auto space-y-3 px-1">
        <div className="rounded-control border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[12.5px] leading-relaxed text-white/55">
          <p className="flex items-center gap-2 font-medium text-white/85">
            <span className={`h-1.5 w-1.5 rounded-full ${down ? 'animate-pulse bg-caution' : health ? 'bg-positive' : 'bg-faint'}`} />
            {down ? 'Reconnecting' : health ? 'All systems running' : 'Connecting'}
          </p>
          {health && (
            <p className="mt-1">
              LightGBM {health.variant}, threshold {pct(health.threshold)}
              <br />
              Agents on {health.llm.enabled ? health.llm.model.replace('openai/', '') : 'rules'}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between px-1 text-[12px] text-white/45">
          <button onClick={() => setHelp(true)} className="flex items-center gap-1.5 hover:text-white">
            <Keyboard size={13} /> Shortcuts
          </button>
          <Link to="/" className="flex items-center gap-1 hover:text-white">
            Product page <ArrowUpRight size={12} />
          </Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-[70] rounded-control bg-ink px-3 py-2 text-canvas focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-screen bg-spine lg:block">{sidebar}</aside>
      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenu(false)}>
          <div className="fade-in absolute inset-0 bg-night/40" />
          <aside
            ref={drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="slide-in absolute inset-y-0 left-0 w-[272px] bg-spine"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/85 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
            <button className={`${buttonClass('ghost', 'sm')} -ml-1.5 lg:hidden`} onClick={() => setMenu(true)} aria-label="Open the menu">
              <Menu size={18} />
            </button>
            <Link to="/app" className="lg:hidden" aria-label="Dashboard">
              <Brand />
            </Link>
            <button
              onClick={() => setPalette(true)}
              className="ml-auto hidden h-9 w-full max-w-sm items-center gap-2.5 rounded-control border border-hairline bg-surface px-3 text-[13.5px] text-faint shadow-card transition hover:text-muted sm:flex lg:ml-0"
            >
              <Search size={15} />
              <span className="flex-1 truncate text-left">Search applicants, pages</span>
              <Kbd>Ctrl K</Kbd>
            </button>
            <div className="ml-auto flex items-center gap-1.5">
              {running > 0 && (
                <Link to="/app/audits" className="hidden sm:block">
                  <StatusPill status={{ key: 'running', label: `${running} running`, tone: 'accent' }} />
                </Link>
              )}
              <button onClick={() => setPalette(true)} className={`${buttonClass('ghost', 'sm')} sm:hidden`} aria-label="Search">
                <Search size={17} />
              </button>
              <button onClick={toggleTheme} className={buttonClass('ghost', 'sm')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
        </header>
        {down && <ApiDown />}
        <main id="main" className="mx-auto max-w-[1240px] px-4 pb-20 pt-7 sm:px-6 sm:pt-8">
          <div key={section} className="page-in">
            <Outlet />
          </div>
        </main>
      </div>
      <Palette open={palette} onClose={() => setPalette(false)} audits={audits ?? []} actions={actions} />
      {help && <Shortcuts onClose={() => setHelp(false)} />}
    </div>
  )
}
