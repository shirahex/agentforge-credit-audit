import { ArrowDown, ArrowUp, ChevronsUpDown, PanelRightOpen } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { dateTime, pct } from '../lib/format'
import { ago, auditStatus, durationSeconds } from '../lib/status'
import type { AuditSummary } from '../types'
import { StatusPill } from './ui'

export type SortKey = 'applicant' | 'status' | 'risk' | 'paths' | 'duration' | 'started'
export interface Sort {
  key: SortKey
  dir: 'asc' | 'desc'
}

const STATUS_ORDER = { review: 0, running: 1, refused: 2, approved: 3, error: 4 }

/** Sorts a copy of the list. Missing values always go last. */
export function sortAudits(list: AuditSummary[], sort: Sort): AuditSummary[] {
  const value = (a: AuditSummary): number | string | null => {
    switch (sort.key) {
      case 'applicant':
        return a.applicant_id
      case 'status':
        return STATUS_ORDER[auditStatus(a).key]
      case 'risk':
        return a.default_probability
      case 'paths':
        return a.decision === 'refused' ? a.paths : null
      case 'duration':
        return durationSeconds(a)
      case 'started':
        return new Date(a.started_at).getTime()
    }
  }
  const sign = sort.dir === 'asc' ? 1 : -1
  return [...list].sort((x, y) => {
    const a = value(x)
    const b = value(y)
    if (a === null && b === null) return 0
    if (a === null) return 1
    if (b === null) return -1
    return (typeof a === 'string' ? a.localeCompare(String(b)) : a - Number(b)) * sign
  })
}

/** Risk of default as a small bar against the refusal threshold. */
export function RiskCell({ p, threshold }: { p: number | null; threshold: number }) {
  if (p === null) return <span className="skeleton inline-block h-2 w-24" />
  const over = p >= threshold
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative h-1.5 w-20 rounded-full bg-hairline">
        <span className={`absolute inset-y-0 left-0 rounded-full ${over ? 'bg-negative' : 'bg-positive'}`} style={{ width: `${Math.min(100, p * 100)}%` }} />
        <span className="absolute -top-1 h-3.5 w-px bg-ink/60" style={{ left: `${threshold * 100}%` }} />
      </span>
      <span className="num w-9 text-right text-[13px] font-medium">{pct(p)}</span>
    </span>
  )
}

function Head({
  id,
  label,
  sort,
  onSort,
  className = '',
  right = false,
}: {
  id: SortKey
  label: string
  sort?: Sort
  onSort?: (s: Sort) => void
  className?: string
  right?: boolean
}) {
  if (!sort || !onSort) return <th className={`py-2.5 font-medium ${className}`}>{label}</th>
  const on = sort.key === id
  const Icon = !on ? ChevronsUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
  const nextDir = on ? (sort.dir === 'desc' ? 'asc' : 'desc') : id === 'applicant' ? 'asc' : 'desc'
  return (
    <th className={`py-1.5 font-medium ${className}`} aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        onClick={() => onSort({ key: id, dir: nextDir })}
        className={`-mx-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 transition-colors hover:bg-hairline/60 hover:text-ink ${on ? 'text-ink' : ''} ${
          right ? 'flex-row-reverse' : ''
        }`}
      >
        {label}
        <Icon size={12} className={on ? 'opacity-90' : 'opacity-40'} />
      </button>
    </th>
  )
}

interface Props {
  audits: AuditSummary[]
  threshold: number
  compact?: boolean
  sort?: Sort
  onSort?: (s: Sort) => void
  /** Row highlighted by the keyboard. */
  active?: string | null
  onActive?: (runId: string) => void
  /** Opens the side preview of an audit. */
  onPeek?: (runId: string) => void
  /** Review inbox: shows why each file was escalated instead of the paths and duration. */
  review?: boolean
}

/** Opens a case: in a new tab with Ctrl, Cmd or the middle button, as a link would. */
function openCase(e: React.MouseEvent, navigate: (to: string) => void, runId: string) {
  const to = `/app/audit/${runId}`
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) window.open(to, '_blank', 'noopener')
  else navigate(to)
}

/** Phones: one card per audit instead of a wide table. */
function AuditCards({ audits, threshold, review }: { audits: AuditSummary[]; threshold: number; review: boolean }) {
  return (
    <ul className="divide-y divide-hairline sm:hidden">
      {audits.map((a) => (
        <li key={a.run_id}>
          <Link to={`/app/audit/${a.run_id}`} className="block px-4 py-3.5 active:bg-raised">
            <span className="flex items-center justify-between gap-3">
              <span className="font-medium">{a.applicant_id}</span>
              <StatusPill status={auditStatus(a)} />
            </span>
            <span className="mt-2 flex items-center justify-between gap-3 text-[12.5px] text-muted">
              <RiskCell p={a.default_probability} threshold={threshold} />
              <span>{ago(a.started_at)}</span>
            </span>
            {review && a.escalation_reason && <span className="mt-1.5 block text-[12.5px] leading-snug text-soft">{sentence(a.escalation_reason)}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function AuditTable({ audits, threshold, compact = false, sort, onSort, active, onActive, onPeek, review = false }: Props) {
  const navigate = useNavigate()
  return (
    <>
    <AuditCards audits={audits} threshold={threshold} review={review} />
    <div className="hidden overflow-x-auto sm:block">
      <table className="w-full min-w-[640px] text-left text-[13.5px]">
        <thead>
          <tr className="border-b border-hairline text-[12.5px] text-muted">
            <Head id="applicant" label="Applicant" sort={sort} onSort={onSort} className="px-5" />
            <Head id="status" label="Status" sort={sort} onSort={onSort} className="px-3" />
            <Head id="risk" label="Default risk" sort={sort} onSort={onSort} className="px-3" />
            {review && <th className="px-3 py-2.5 font-medium">Why a person decides</th>}
            {!compact && !review && <Head id="paths" label="Ways to approval" sort={sort} onSort={onSort} className="px-3" />}
            {!compact && !review && <Head id="duration" label="Duration" sort={sort} onSort={onSort} className="px-3" />}
            <Head id="started" label="Started" sort={sort} onSort={onSort} className="px-5 text-right" right />
            {onPeek && <th className="w-10 pr-3" aria-label="Preview" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {audits.map((a) => {
            const secs = durationSeconds(a)
            return (
              <tr
                key={a.run_id}
                id={`row-${a.run_id}`}
                data-active={active === a.run_id}
                onClick={(e) => openCase(e, navigate, a.run_id)}
                onAuxClick={(e) => e.button === 1 && !(e.target as Element).closest('a') && openCase(e, navigate, a.run_id)}
                onMouseEnter={() => onActive?.(a.run_id)}
                className="group cursor-pointer transition-colors hover:bg-raised"
              >
                <td className="px-5 py-3">
                  <a href={`/app/audit/${a.run_id}`} onClick={(e) => e.preventDefault()} className="font-medium text-ink hover:underline">
                    {a.applicant_id}
                  </a>
                  <span className="ml-2 font-mono text-[11.5px] text-faint">{a.run_id.slice(0, 6)}</span>
                </td>
                <td className="px-3 py-3">
                  <StatusPill status={auditStatus(a)} />
                </td>
                <td className="px-3 py-3">
                  <RiskCell p={a.default_probability} threshold={threshold} />
                </td>
                {review && (
                  <td className="max-w-[22rem] px-3 py-3 text-[13px] leading-snug text-soft">
                    {a.escalation_reason ? sentence(a.escalation_reason) : <span className="text-faint">Escalated by a rule</span>}
                  </td>
                )}
                {!compact && !review && (
                  <td className="num px-3 py-3 text-soft">
                    {a.decision === 'refused' ? (
                      <>
                        <span className={a.paths > 0 ? 'font-medium text-ink' : ''}>{a.paths}</span>
                        <span className="text-muted">
                          {' '}
                          after {a.attempts} attempt{a.attempts === 1 ? '' : 's'}
                        </span>
                      </>
                    ) : a.done ? (
                      <span className="text-faint">Not needed</span>
                    ) : null}
                  </td>
                )}
                {!compact && !review && <td className="num px-3 py-3 text-soft">{secs === null ? '' : `${secs.toFixed(secs < 10 ? 1 : 0)} s`}</td>}
                <td className="px-5 py-3 text-right text-muted" title={dateTime(a.started_at)}>
                  {ago(a.started_at)}
                </td>
                {onPeek && (
                  <td className="pr-3 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onPeek(a.run_id)
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-faint transition hover:bg-hairline/70 hover:text-ink lg:opacity-0 lg:group-hover:opacity-100 lg:group-data-[active=true]:opacity-100"
                      aria-label={`Preview ${a.applicant_id}`}
                      title="Preview (Space)"
                    >
                      <PanelRightOpen size={15} />
                    </button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
    </>
  )
}
