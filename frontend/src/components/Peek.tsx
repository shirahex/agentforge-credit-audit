import { ArrowRight, ChevronDown, ChevronUp, CircleAlert, FileText, ShieldCheck, ShieldX, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAudit, getSchema, reportUrl } from '../lib/api'
import { useDialogFocus } from '../lib/hooks'
import { dateTime, dm, pct } from '../lib/format'
import { auditStatus, durationSeconds } from '../lib/status'
import type { AuditRecord, Schema } from '../types'
import { RiskRuler } from './RiskRuler'
import { Kbd, StatusPill, buttonClass } from './ui'

let schemaCache: Promise<Schema> | null = null
const loadSchema = () => (schemaCache ??= getSchema().catch((e) => ((schemaCache = null), Promise.reject(e))))

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-surface px-4 py-2.5">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="num mt-0.5 truncate text-[14px] font-medium">{children}</dd>
    </div>
  )
}

/** Side panel with the essentials of one audit, without leaving the list. */
export function Peek({
  runId,
  threshold,
  onClose,
  onMove,
  position,
}: {
  runId: string
  threshold: number
  onClose: () => void
  onMove: (step: 1 | -1) => void
  position: string
}) {
  const [record, setRecord] = useState<AuditRecord | null>(null)
  const [schema, setSchema] = useState<Schema | null>(null)
  const [failedId, setFailedId] = useState<string | null>(null)
  const box = useDialogFocus<HTMLElement>(true)

  useEffect(() => {
    loadSchema().then(setSchema).catch(() => {})
  }, [])
  useEffect(() => {
    let alive = true
    getAudit(runId)
      .then((r) => alive && setRecord(r))
      .catch(() => alive && setFailedId(runId))
    return () => {
      alive = false
    }
  }, [runId])

  const r = record?.run_id === runId ? record : null
  const failed = failedId === runId && !r
  const result = r?.result ?? null
  const score = r?.events.findLast((e) => e.payload.score)?.payload.score
  const app = r?.application
  const purpose = schema?.features.find((f) => f.name === 'purpose')?.options.find((o) => o.value === app?.purpose)?.label
  const best = result?.counterfactuals?.[0]
  const factors = (score?.top_factors ?? []).slice(0, 4)
  const widest = Math.max(0.01, ...factors.map((f) => Math.abs(f.contribution)))
  const secs = r ? durationSeconds(r) : null

  return (
    <div className="fixed inset-0 z-40" role="presentation">
      <div className="fade-in absolute inset-0 bg-night/25 lg:bg-night/10" onClick={onClose} />
      <aside
        ref={box}
        tabIndex={-1}
        data-autofocus
        role="dialog"
        aria-modal="true"
        aria-label="Audit preview"
        className="slide-in absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col outline-none border-l border-hairline bg-canvas shadow-lift"
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-hairline px-4">
          <div className="flex items-center gap-0.5">
            <button onClick={() => onMove(-1)} className={buttonClass('ghost', 'sm')} aria-label="Previous audit" title="Previous (K)">
              <ChevronUp size={15} />
            </button>
            <button onClick={() => onMove(1)} className={buttonClass('ghost', 'sm')} aria-label="Next audit" title="Next (J)">
              <ChevronDown size={15} />
            </button>
          </div>
          <span className="num text-[12.5px] text-muted">{position}</span>
          <div className="ml-auto flex items-center gap-2">
            <Link to={`/app/audit/${runId}`} className={buttonClass('primary', 'sm')}>
              Open case <ArrowRight size={14} />
            </Link>
            <button onClick={onClose} className={buttonClass('ghost', 'sm')} aria-label="Close the preview" title="Close (Esc)">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {failed && <p className="text-[13.5px] text-negative">This audit could not be loaded.</p>}
          {!r && !failed && (
            <div className="space-y-3">
              <div className="skeleton h-7 w-40" />
              <div className="skeleton h-4 w-64" />
              <div className="skeleton mt-6 h-24" />
              <div className="skeleton h-16" />
            </div>
          )}
          {r && (
            <div key={runId} className="settle space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-[21px] font-semibold leading-tight">{r.applicant_id}</h2>
                  <StatusPill status={auditStatus(r)} />
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  Started {dateTime(r.started_at)}
                  {secs !== null && `, closed in ${secs.toFixed(secs < 10 ? 1 : 0)} s`}
                  {result?.report_id && <span className="font-mono text-[12px] text-faint">, {result.report_id}</span>}
                </p>
              </div>

              {app && (
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-control border border-hairline bg-hairline">
                  <Fact label="Amount">{dm(Number(app.credit_amount))}</Fact>
                  <Fact label="Duration">{String(app.duration_months)} months</Fact>
                  <Fact label="Purpose">{purpose ?? String(app.purpose).replace(/_/g, ' ')}</Fact>
                  <Fact label="Age">{String(app.age)} years</Fact>
                </dl>
              )}

              {r.default_probability !== null && (
                <section>
                  <h3 className="mb-1 text-[13px] font-medium text-soft">Default risk</h3>
                  <RiskRuler value={r.default_probability} threshold={threshold} />
                </section>
              )}

              {result?.escalated && !r.review && (
                <p className="flex gap-2.5 rounded-control bg-caution/10 px-3.5 py-3 text-[13.5px] text-soft ring-1 ring-inset ring-caution/25">
                  <CircleAlert size={16} className="mt-0.5 shrink-0 text-caution" />
                  <span>
                    <span className="font-medium text-ink">Waiting for a reviewer.</span> Escalated because {result.escalation_reason ?? 'a rule required it'}.
                  </span>
                </p>
              )}
              {r.review && (
                <p className="rounded-control bg-raised px-3.5 py-3 text-[13.5px] text-soft ring-1 ring-inset ring-hairline">
                  <span className="font-medium text-ink">
                    {r.review.outcome === 'approved' ? 'Approved' : 'Refused'} by {r.review.reviewer || 'a reviewer'}.
                  </span>{' '}
                  {r.review.comment}
                </p>
              )}

              {best && (
                <section>
                  <h3 className="mb-2 text-[13px] font-medium text-soft">
                    Easiest way to approval
                    {result && result.counterfactuals.length > 1 && <span className="font-normal text-muted"> (1 of {result.counterfactuals.length})</span>}
                  </h3>
                  <div className="rounded-control border border-hairline bg-surface px-4 py-3.5">
                    <p className="text-[14px] font-medium leading-snug">{best.statement}</p>
                    <p className="num mt-2 text-[13px]">
                      <span className="text-muted line-through decoration-faint">{pct(r.default_probability ?? 0)}</span>
                      <span className="ml-2 font-semibold text-positive">{pct(best.new_probability)}</span>
                      <span className="text-muted"> after the change</span>
                    </p>
                  </div>
                </section>
              )}
              {result?.decision === 'refused' && !best && (
                <p className="text-[13.5px] text-muted">No verified way to approval after {result.attempts} attempts.</p>
              )}

              {factors.length > 0 && (
                <section>
                  <h3 className="mb-2 text-[13px] font-medium text-soft">What drives the score</h3>
                  <ul className="space-y-2">
                    {factors.map((f) => (
                      <li key={f.feature} className="grid grid-cols-[minmax(0,1fr)_88px] items-center gap-3 text-[13px]">
                        <span className="min-w-0">
                          <span className="block truncate text-ink">{f.label}</span>
                          <span className="block truncate text-[12px] text-muted">{f.value_label}</span>
                        </span>
                        <span className="flex h-1.5 items-center rounded-full bg-hairline" title={f.contribution > 0 ? 'Raises the risk' : 'Lowers the risk'}>
                          <span
                            className={`h-1.5 rounded-full ${f.contribution > 0 ? 'bg-negative' : 'bg-positive'}`}
                            style={{ width: `${(Math.abs(f.contribution) / widest) * 100}%` }}
                          />
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {result?.fairness && (
                <p className="flex items-start gap-2.5 text-[13.5px] text-soft">
                  {result.fairness.passed ? (
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-positive" />
                  ) : (
                    <ShieldX size={16} className="mt-0.5 shrink-0 text-negative" />
                  )}
                  <span>{result.fairness.passed ? 'Fairness checks passed.' : 'A fairness check failed.'} {result.fairness.flip_test_passed ? 'Flipping a sensitive attribute does not change the decision.' : 'Flipping a sensitive attribute changes the decision.'}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-hairline px-4 py-3">
          <span className="hidden items-center gap-1.5 text-[12px] text-faint sm:flex">
            <Kbd>J</Kbd>
            <Kbd>K</Kbd> to move, <Kbd>Enter</Kbd> to open
          </span>
          {r?.done && result && (
            <a href={reportUrl(runId)} className={buttonClass('secondary', 'sm')}>
              <FileText size={14} /> PDF report
            </a>
          )}
        </div>
      </aside>
    </div>
  )
}
