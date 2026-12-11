import { Download, FilePlus2, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuditTable, sortAudits, type Sort } from '../components/AuditTable'
import { Peek } from '../components/Peek'
import { Card, Empty, Kbd, PageHeader, Tabs, buttonClass } from '../components/ui'
import { useAudits, useHealth, useTitle } from '../lib/hooks'
import { auditStatus, durationSeconds, type Status } from '../lib/status'
import type { AuditSummary } from '../types'

type Filter = 'all' | Status['key']

/** The list as a CSV file, as shown (filter and order). */
function exportCsv(list: AuditSummary[]) {
  const rows = [
    ['run_id', 'applicant_id', 'status', 'default_probability', 'paths', 'attempts', 'escalated', 'started_at', 'duration_s'],
    ...list.map((a) => [
      a.run_id,
      a.applicant_id,
      auditStatus(a).label,
      a.default_probability ?? '',
      a.decision === 'refused' ? a.paths : '',
      a.attempts,
      a.escalated,
      a.started_at,
      durationSeconds(a)?.toFixed(1) ?? '',
    ]),
  ]
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `agentforge-audits-${new Date().toISOString().slice(0, 10)}.csv` })
  link.click()
  URL.revokeObjectURL(url)
}

/** All audits, or the review inbox when `review` is set. */
export function Audits({ review = false }: { review?: boolean }) {
  const { audits, error } = useAudits()
  const { health } = useHealth()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  // The inbox shows the file that has waited longest first.
  const [sort, setSort] = useState<Sort>({ key: 'started', dir: review ? 'asc' : 'desc' })
  useTitle(review ? 'Review inbox' : 'Audits')
  const [hovered, setActive] = useState<string | null>(null)
  const [peek, setPeek] = useState<string | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const threshold = health?.threshold ?? 0.26

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, running: 0, review: 0, approved: 0, refused: 0, error: 0 }
    for (const a of audits ?? []) {
      c.all += 1
      c[auditStatus(a).key] += 1
    }
    return c
  }, [audits])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    const kept = (audits ?? []).filter((a) => {
      const key = auditStatus(a).key
      if (review ? key !== 'review' : filter !== 'all' && key !== filter) return false
      return !s || a.applicant_id.toLowerCase().includes(s) || a.run_id.startsWith(s)
    })
    return sortAudits(kept, sort)
  }, [audits, review, filter, q, sort])
  // The highlighted row, kept only while it is in the list.
  const active = hovered && shown.some((a) => a.run_id === hovered) ? hovered : null

  const move = (step: 1 | -1, from: string | null) => {
    if (!shown.length) return null
    const i = from ? shown.findIndex((a) => a.run_id === from) : -1
    const next = shown[Math.max(0, Math.min(shown.length - 1, i < 0 ? 0 : i + step))].run_id
    setActive(next)
    document.getElementById(`row-${next}`)?.scrollIntoView({ block: 'nearest' })
    return next
  }

  // Linear-style keys: J/K or arrows to move, Enter to open, Space to preview, / to search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : document.body
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (el.closest('input, textarea, select, [contenteditable="true"], [role="dialog"][aria-label="Search"]')) {
        if (e.key === 'Escape' && el === search.current) search.current?.blur()
        return
      }
      const k = e.key
      if ((k === 'Enter' || k === ' ') && el.closest('button, a')) return
      if (k === 'j' || k === 'ArrowDown') {
        e.preventDefault()
        const n = move(1, peek ?? active)
        if (peek && n) setPeek(n)
      } else if (k === 'k' || k === 'ArrowUp') {
        e.preventDefault()
        const n = move(-1, peek ?? active)
        if (peek && n) setPeek(n)
      } else if (k === 'Enter' && (peek ?? active)) {
        navigate(`/app/audit/${peek ?? active}`)
      } else if (k === ' ' && active) {
        e.preventDefault()
        setPeek((p) => (p ? null : active))
      } else if (k === 'Escape') {
        setPeek(null)
      } else if (k === '/') {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const peekIndex = peek ? shown.findIndex((a) => a.run_id === peek) : -1

  return (
    <>
      <PageHeader
        title={review ? 'Review inbox' : 'Audits'}
        sub={
          review
            ? 'Files the agents did not close on their own, longest waiting first. Open one, read the case and decide; the agents then issue the final report and letter.'
            : 'Every audit the agents have run, with its outcome, risk and ways to approval.'
        }
        actions={
          <>
            {audits && audits.length > 0 && (
              <button onClick={() => exportCsv(shown)} className={buttonClass('secondary')} title="Download the rows shown as a CSV file">
                <Download size={15} /> Export
              </button>
            )}
            <Link to="/app/new" className={buttonClass('primary')}>
              <FilePlus2 size={15} /> New audit
            </Link>
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-2">
          {!review ? (
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: 'all', label: 'All', count: counts.all },
                { id: 'review', label: 'Needs review', count: counts.review },
                { id: 'refused', label: 'Refused', count: counts.refused },
                { id: 'approved', label: 'Approved', count: counts.approved },
                { id: 'running', label: 'Running', count: counts.running },
              ]}
            />
          ) : (
            <span />
          )}
          <label className="relative mb-2 block w-full sm:w-64">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input
              ref={search}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by applicant or run"
              className="h-8 w-full rounded-control border border-hairline bg-surface pl-8 pr-8 text-[13.5px] outline-none placeholder:text-faint focus:border-accent"
            />
            {q ? (
              <button onClick={() => setQ('')} className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-faint hover:text-ink" aria-label="Clear the filter">
                <X size={13} />
              </button>
            ) : (
              <span className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 sm:block">
                <Kbd>/</Kbd>
              </span>
            )}
          </label>
        </div>
        {error && !audits && <p className="px-5 py-6 text-[13.5px] text-negative">The audits could not be loaded: the API does not answer.</p>}
        {!audits && !error && (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-5" />
            ))}
          </div>
        )}
        {audits && shown.length > 0 && (
          <>
            <AuditTable audits={shown} threshold={threshold} sort={sort} onSort={setSort} active={peek ?? active} onActive={setActive} onPeek={setPeek} review={review} />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline px-5 py-2.5 text-[12px] text-muted">
              <span className="num">
                {review ? `${shown.length} waiting for a decision` : `${shown.length} of ${counts.all} audit${counts.all === 1 ? '' : 's'}`}
              </span>
              <span className="hidden items-center gap-1.5 text-faint md:flex">
                <Kbd>J</Kbd>
                <Kbd>K</Kbd> move <span className="mx-1 text-hairline">|</span>
                <Kbd>Space</Kbd> preview <span className="mx-1 text-hairline">|</span>
                <Kbd>Enter</Kbd> open
              </span>
            </div>
          </>
        )}
        {audits && shown.length === 0 && (
          <Empty
            title={review ? 'The inbox is empty' : 'No audit matches'}
            action={
              q || filter !== 'all' ? (
                <button
                  onClick={() => {
                    setQ('')
                    setFilter('all')
                  }}
                  className={buttonClass('secondary', 'sm')}
                >
                  Clear the filters
                </button>
              ) : undefined
            }
          >
            {review ? 'Nothing is waiting for a decision. Run the "Borderline score" or "Sensitive attribute" sample to see an escalation.' : 'Change the filter or start a new audit.'}
          </Empty>
        )}
      </Card>
      {peek && (
        <Peek
          runId={peek}
          threshold={threshold}
          onClose={() => setPeek(null)}
          position={peekIndex >= 0 ? `${peekIndex + 1} of ${shown.length}` : ''}
          onMove={(step) => {
            const n = move(step, peek)
            if (n) setPeek(n)
          }}
        />
      )}
    </>
  )
}
