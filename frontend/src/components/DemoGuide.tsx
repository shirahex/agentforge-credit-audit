import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { visitedPaths } from '../lib/hooks'
import type { AuditSummary } from '../types'
import { Card, CardHeader } from './ui'

const HIDDEN = 'af-guide-hidden'

/** A short walkthrough of what the console shows, ticked off as the pages are opened. */
export function DemoGuide({ audits }: { audits: AuditSummary[] }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDDEN) === '1'
    } catch {
      return false
    }
  })
  if (hidden) return null

  const seen = visitedPaths()
  const opened = (a: AuditSummary) => seen.has(`/app/audit/${a.run_id}`)
  const withPath = audits.filter((a) => a.done && a.decision === 'refused' && a.paths > 0)
  const waiting = audits.find((a) => a.status === 'awaiting_review')

  const steps = [
    { label: 'Run an audit on a sample file', done: audits.length > 0, to: '/app/new' },
    {
      label: 'Open a refusal and its ways to approval',
      done: withPath.some(opened),
      to: withPath[0] ? `/app/audit/${withPath[0].run_id}` : '/app/new',
    },
    { label: 'Decide a file in the review inbox', done: audits.some((a) => a.review), to: waiting ? `/app/audit/${waiting.run_id}` : '/app/review' },
    { label: 'Check the model and its fairness', done: seen.has('/app/model'), to: '/app/model' },
  ]
  const count = steps.filter((s) => s.done).length
  const hide = () => {
    try {
      localStorage.setItem(HIDDEN, '1')
    } catch {
      /* the choice lasts for this visit */
    }
    setHidden(true)
  }

  return (
    <Card>
      <CardHeader
        title={count === steps.length ? 'Walkthrough complete' : 'Walkthrough'}
        aside={
          <button onClick={hide} className="-mr-1.5 flex h-7 w-7 items-center justify-center rounded-md text-faint hover:bg-hairline/60 hover:text-ink" aria-label="Hide the walkthrough">
            <X size={14} />
          </button>
        }
      >
        {count} of {steps.length} done
      </CardHeader>
      <div className="px-5 pt-3">
        <div className="h-1 overflow-hidden rounded-full bg-hairline">
          <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(count / steps.length) * 100}%` }} />
        </div>
      </div>
      <ol className="px-2 py-2">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link to={s.to} className="group flex items-center gap-3 rounded-control px-3 py-2 text-[13.5px] transition-colors hover:bg-raised">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                  s.done ? 'bg-accent text-white' : 'text-muted ring-1 ring-inset ring-hairline group-hover:ring-accent/50'
                }`}
              >
                {s.done ? <Check size={12} strokeWidth={3} /> : i + 1}
              </span>
              <span className={s.done ? 'text-muted line-through decoration-faint' : 'text-ink'}>{s.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  )
}
