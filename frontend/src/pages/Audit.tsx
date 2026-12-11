import { ChevronDown, ChevronRight, Download, FileText, FlaskConical, ListTree, ScanSearch } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ApplicantFile } from '../components/ApplicantFile'
import { CaseNav } from '../components/CaseNav'
import { Pipeline, PipelineStrip } from '../components/Pipeline'
import { RiskRuler } from '../components/RiskRuler'
import { Timeline } from '../components/Timeline'
import { Trail } from '../components/Trail'
import { Waterfall } from '../components/Waterfall'
import { WhatIf } from '../components/WhatIf'
import { Card, CardHeader, Pill, StatusPill, Tabs, buttonClass } from '../components/ui'
import { getAudit, getSchema, letterUrl, reportUrl, sendReview, streamEvents, traceUrl } from '../lib/api'
import { clock, dateTime, dm, pct, pipelineView } from '../lib/format'
import { useTitle } from '../lib/hooks'
import { auditStatus } from '../lib/status'
import type { AgentEvent, AuditDecision, AuditRecord, Counterfactual, Decision, FairnessVerdict, Review, Schema } from '../types'

type Tab = 'overview' | 'file' | 'recourse' | 'whatif' | 'fairness' | 'timeline' | 'documents'
const TABS: Tab[] = ['overview', 'file', 'recourse', 'whatif', 'fairness', 'timeline', 'documents']

const PROTECTED_LABEL: Record<string, string> = { sex: 'Sex', foreign_worker: 'Foreign worker status', age: 'Age' }
const GROUP_NAME: Record<string, string> = { foreign: 'foreign workers', non_foreign: 'non-foreign workers', male: 'men', female: 'women' }
const groupName = (g: string) => GROUP_NAME[g] ?? `applicants aged ${g.replace('-', ' to ').replace('+', ' and over')}`
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const similar = (s: number) => `${s >= 1 ? 100 : Math.min(99, Math.floor(s * 100))}%`

function Stamp({ decision, pending }: { decision: Decision; pending: boolean }) {
  const color = pending ? 'var(--color-caution)' : decision === 'approved' ? 'var(--color-positive)' : 'var(--color-negative)'
  const word = pending ? 'Review' : decision === 'approved' ? 'Approved' : 'Refused'
  return (
    <div
      className="stamp pointer-events-none hidden select-none rounded-[10px] border-[3px] px-4 py-1.5 text-center sm:block"
      style={{ borderColor: color, color, boxShadow: `inset 0 0 0 2px var(--color-surface), inset 0 0 0 3.5px ${color}` }}
      aria-hidden="true"
    >
      <span className="block text-[22px] font-bold uppercase leading-none tracking-[0.12em]">{word}</span>
      <span className="mt-1 block text-[9.5px] font-semibold uppercase tracking-[0.2em] opacity-80">AgentForge audit</span>
    </div>
  )
}

function Path({ cf, from, threshold, onShow, onTry }: { cf: Counterfactual; from: number; threshold: number; onShow: () => void; onTry: () => void }) {
  return (
    <li className="px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <p className="max-w-xl text-[15px] font-medium leading-snug">{cf.statement}</p>
        <p className="num shrink-0 text-right">
          <span className="text-muted line-through decoration-faint">{pct(from)}</span>
          <span className="ml-2 text-[16px] font-semibold text-positive">{pct(cf.new_probability)}</span>
        </p>
      </div>
      <div className="mt-3 max-w-xl">
        <RiskRuler value={from} to={cf.new_probability} threshold={threshold} compact />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Pill tone={cf.effort === 'immediate' ? 'positive' : 'accent'}>{cf.effort === 'immediate' ? 'Can be done now' : 'Takes time'}</Pill>
        <Pill tone="muted">{cf.source === 'dice' ? 'Found by DiCE' : 'Exhaustive search'}</Pill>
        {cf.robust && <Pill tone="muted">Robust margin</Pill>}
        {cf.plausibility && <Pill tone="muted">{pct(cf.plausibility.neighbours_repaid)} of nearest past applicants repaid</Pill>}
      </div>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <button onClick={onShow} className={buttonClass('secondary', 'sm')}>
          <ScanSearch size={13} /> Show the changes on the file
        </button>
        <button onClick={onTry} className={buttonClass('ghost', 'sm')}>
          <FlaskConical size={13} /> Try it in the simulator
        </button>
      </div>
    </li>
  )
}

function GroupFairness({ fairness }: { fairness: FairnessVerdict }) {
  if (!fairness.group_context?.length) return null
  const m = fairness.metrics
  return (
    <Card>
      <CardHeader title="How the model treats this applicant's groups">Fairlearn approval rates on the 200 held-out files. They describe the model, not this file.</CardHeader>
      <ul className="divide-y divide-hairline">
        {fairness.group_context.map((c) => (
          <li key={c.attribute} className="grid gap-x-4 gap-y-1 px-5 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <span className="text-[13.5px] text-muted">{c.label}</span>
            <span>
              <span className="flex items-center gap-3">
                <span className="h-2 flex-1 rounded-full bg-hairline">
                  <span className={`block h-2 rounded-full ${c.disadvantaged ? 'bg-caution' : 'bg-ink'}`} style={{ width: `${c.approval_rate * 100}%` }} />
                </span>
                <span className="num w-10 text-right text-[13px] font-medium">{pct(c.approval_rate)}</span>
              </span>
              <span className="mt-1 block text-[13px] text-soft">
                {!c.comparable
                  ? 'Too few test files in the other group to compare.'
                  : c.gap > 0.005
                    ? sentence(`${groupName(c.group)} are approved ${(c.gap * 100).toFixed(0)} points less often than ${groupName(c.best_group)}.`)
                    : sentence(`${groupName(c.group)} are approved as often as the most approved group.`)}{' '}
                {c.comparable && (
                  <span className="num text-muted">
                    Largest gap {((m[`dp_diff_${c.attribute}`] ?? 0) * 100).toFixed(0)} pts, equalized odds {((m[`eo_diff_${c.attribute}`] ?? 0) * 100).toFixed(0)} pts.
                  </span>
                )}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {fairness.notes.map((n) => (
        <p key={n} className="mx-5 mb-4 rounded-control bg-caution/10 px-4 py-3 text-[13px] text-caution">
          {n} Recorded for the reviewer; it does not change the decision.
        </p>
      ))}
    </Card>
  )
}

const REVIEWER = 'af-reviewer'
function savedReviewer() {
  try {
    return localStorage.getItem(REVIEWER) ?? ''
  } catch {
    return ''
  }
}

function ReviewPanel({
  applicant,
  reason,
  review,
  onSend,
}: {
  applicant: string
  reason: string
  review: Review | null
  onSend: (o: Decision, who: string, why: string) => Promise<void>
}) {
  const [who, setWho] = useState(savedReviewer)
  const [why, setWhy] = useState('')
  const [confirm, setConfirm] = useState<Decision | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tried, setTried] = useState(false)

  if (review)
    return (
      <div className="settle flex flex-wrap items-start gap-x-6 gap-y-2 rounded-panel border border-hairline bg-surface px-5 py-4 shadow-card">
        <Pill tone={review.outcome === 'approved' ? 'positive' : 'negative'}>{review.outcome === 'approved' ? 'Approved by a person' : 'Refused by a person'}</Pill>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium">
            {review.reviewer} decided at {clock(review.at)}
          </p>
          {review.comment && <p className="mt-0.5 max-w-2xl text-[13.5px] text-soft">{review.comment}</p>}
        </div>
      </div>
    )

  const whoOk = who.trim().length >= 2
  const whyOk = why.trim().length >= 10
  function ask(outcome: Decision) {
    setTried(true)
    setError(null)
    if (whoOk && whyOk) setConfirm(outcome)
  }
  async function send() {
    if (!confirm) return
    setBusy(true)
    setError(null)
    try {
      localStorage.setItem(REVIEWER, who.trim())
    } catch {
      /* not remembered */
    }
    try {
      await onSend(confirm, who.trim(), why.trim())
    } catch {
      setError('The decision was not saved. Check your connection, then confirm again.')
      setBusy(false)
    }
  }
  const input = (bad: boolean) =>
    `mt-1 w-full rounded-control border bg-surface px-3 py-2 text-[14px] text-ink focus:outline-none ${bad ? 'border-negative focus:border-negative' : 'border-hairline focus:border-accent'}`

  return (
    <section aria-labelledby="review-title" className="settle rounded-panel border border-caution/40 bg-caution/[0.06] p-5">
      <Pill tone="caution">A person decides this file</Pill>
      <h2 id="review-title" className="mt-3 max-w-2xl text-[17px] font-semibold leading-snug">
        The agents stopped because {reason}.
      </h2>
      <p className="mt-1 max-w-2xl text-[13.5px] text-soft">
        Read the explanation, the ways to approval and the fairness checks below, then record your decision. The agents then issue the final report and letter.
      </p>
      {confirm === null ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
            <label className="text-[13px] text-soft">
              Your name
              <input className={input(tried && !whoOk)} value={who} onChange={(e) => setWho(e.target.value)} placeholder="First and last name" autoComplete="name" />
              {tried && !whoOk && <span className="mt-1 block text-[12px] text-negative">Enter your name: it goes in the report.</span>}
            </label>
            <label className="text-[13px] text-soft">
              Reason for the decision
              <textarea
                rows={2}
                className={`${input(tried && !whyOk)} resize-y`}
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                placeholder="What settled it, in a sentence. Recorded in the report and the audit trail."
              />
              {tried && !whyOk && <span className="mt-1 block text-[12px] text-negative">Give a reason of at least a few words.</span>}
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => ask('approved')} className={buttonClass('dark')}>
              Approve the loan
            </button>
            <button onClick={() => ask('refused')} className={buttonClass('secondary')}>
              Refuse the loan
            </button>
          </div>
        </>
      ) : (
        <div className="settle mt-4 rounded-control border border-hairline bg-surface p-4" role="alertdialog" aria-labelledby="confirm-title">
          <p id="confirm-title" className="text-[15px] font-semibold">
            {confirm === 'approved' ? 'Approve' : 'Refuse'} the loan of applicant {applicant}?
          </p>
          <p className="mt-1 text-[13.5px] text-soft">
            This closes the case under your name, {who.trim()}. The final report and the letter to the applicant are issued, and the decision cannot be changed here.
          </p>
          {error && <p className="mt-2 text-[13px] text-negative">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={send} disabled={busy} className={buttonClass(confirm === 'approved' ? 'primary' : 'dark')} autoFocus>
              {busy ? 'Saving' : `Yes, ${confirm === 'approved' ? 'approve' : 'refuse'}`}
            </button>
            <button onClick={() => setConfirm(null)} disabled={busy} className={buttonClass('secondary')}>
              Go back
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function Documents({ id, decision }: { id: string; decision: AuditDecision }) {
  const draft = decision.letter_status === 'draft'
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader
          title="Applicant letter"
          aside={<Pill tone={draft ? 'caution' : 'positive'}>{draft ? 'Draft, sent after review' : 'Final'}</Pill>}
        >
          In French, written by the Arbitre et Rédacteur
        </CardHeader>
        <div className="p-5">
          <div className="rounded-md border border-hairline bg-white px-7 py-8 text-[13.5px] leading-relaxed text-[#1f2633] shadow-lift" lang="fr">
            <p className="whitespace-pre-line">{decision.letter || 'No letter for this audit.'}</p>
          </div>
          <a href={letterUrl(id)} className={`${buttonClass('secondary', 'sm')} mt-4`}>
            <Download size={13} /> Download as text
          </a>
        </div>
      </Card>
      <Card>
        <CardHeader title="Audit report" aside={decision.report_id ?? undefined}>
          {draft ? 'Interim: issued again with the reviewer decision' : 'PDF with every step, figure and tool call'}
        </CardHeader>
        <div className="p-5">
          <iframe title="Audit report" src={reportUrl(id)} className="h-[520px] w-full rounded-md border border-hairline bg-white" />
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={reportUrl(id)} className={buttonClass('primary', 'sm')}>
              <Download size={13} /> Download PDF
            </a>
            <a href={traceUrl(id)} className={buttonClass('secondary', 'sm')}>
              <ListTree size={13} /> Trace (JSONL)
            </a>
          </div>
        </div>
      </Card>
    </div>
  )
}

export function Audit() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const [record, setRecord] = useState<AuditRecord | null>(null)
  const [schema, setSchema] = useState<Schema | null>(null)
  const [events, setEvents] = useState<AgentEvent[]>([])
  const [done, setDone] = useState(false)
  const [missing, setMissing] = useState(false)
  const [flow, setFlow] = useState(false)

  // Tab and highlighted path live in the address, so a reload, a shared link and Back all keep them.
  const asked = params.get('tab') as Tab | null
  const pathParam = Number(params.get('path'))
  const picked = Number.isInteger(pathParam) && pathParam > 0 ? pathParam - 1 : null
  const show = (tab: Tab, path: number | null = picked, replace = false) => {
    const next = new URLSearchParams()
    if (tab !== 'overview') next.set('tab', tab)
    if (path !== null && (tab === 'file' || tab === 'recourse' || tab === 'whatif')) next.set('path', String(path + 1))
    setParams(next, { replace })
  }

  useEffect(() => {
    setEvents([])
    setDone(false)
    setMissing(false)
    setRecord(null)
    setFlow(false)
    getSchema().then(setSchema).catch(() => {})
    let close = () => {}
    getAudit(id)
      .then((r) => {
        setRecord(r)
        close = streamEvents(
          id,
          (e) => setEvents((prev) => (prev.some((p) => p.seq === e.seq) ? prev : [...prev, e])),
          () => {
            setDone(true)
            getAudit(id).then(setRecord).catch(() => {})
          },
        )
      })
      .catch(() => setMissing(true))
    return () => close()
  }, [id])

  const view = useMemo(() => pipelineView(events, done, schema?.max_attempts ?? 3), [events, done, schema])
  const last = <K extends keyof AgentEvent['payload']>(key: K) => events.findLast((e) => e.payload[key] !== undefined)?.payload[key]
  useTitle(record ? `Applicant ${record.applicant_id}` : 'Audit')

  if (missing)
    return (
      <Card className="mx-auto mt-10 max-w-lg p-8 text-center">
        <h1 className="display text-[30px]">This audit does not exist</h1>
        <p className="mt-2 text-muted">No audit is stored under this address. It may have been made on a server that has since restarted.</p>
        <Link to="/app/audits" className={`${buttonClass('primary')} mt-5`}>
          Open the audits
        </Link>
      </Card>
    )

  const app = record?.application
  const analysis = last('analysis')
  const score = last('score')
  const fairness = last('fairness')
  const decision = record?.result ?? last('decision')
  const scoreEvent = events.find((e) => e.node === 'modele_scoring')
  const attempts = events.filter((e) => e.node === 'generateur_contrefactuels')
  const verdicts = events.filter((e) => e.node === 'verificateur_equite')
  const paths = decision?.counterfactuals ?? verdicts.at(-1)?.payload.counterfactuals ?? []
  const searching = !done && score?.decision === 'refused' && !decision
  const closest = attempts.at(-1)?.payload.counterfactuals?.find((c) => !c.valid && c.actionable)
  const purpose = schema?.features.find((f) => f.name === 'purpose')?.options.find((o) => o.value === app?.purpose)?.label
  const failure = events.find((e) => e.status === 'error')
  const tone = score?.decision === 'refused' ? 'text-negative' : 'text-positive'
  const status = record ? auditStatus({ ...record, done: done && record.status !== 'running' ? true : record.done }) : null
  const pending = record?.status === 'awaiting_review'
  const finished = Boolean(decision && done)
  const llmSteps = events.filter((e) => e.mode === 'llm').length
  const refused = score?.decision === 'refused'
  const best = paths[0]

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    ...(refused ? [{ id: 'recourse' as Tab, label: 'Ways to approval', count: paths.length }] : []),
    ...(score && !refused ? [{ id: 'whatif' as Tab, label: 'What-if simulator' }] : []),
    ...(app && schema ? [{ id: 'file' as Tab, label: 'Applicant file' }] : []),
    ...(fairness ? [{ id: 'fairness' as Tab, label: 'Fairness' }] : []),
    ...(events.length > 1 ? [{ id: 'timeline' as Tab, label: 'Activity' }] : []),
    ...(finished ? [{ id: 'documents' as Tab, label: 'Documents' }] : []),
  ]
  // An address for a tab that does not exist (yet) shows the overview.
  const wanted: Tab = asked && TABS.includes(asked) ? (asked === 'whatif' && refused ? 'recourse' : asked) : 'overview'
  const tab: Tab = tabs.some((t) => t.id === wanted) ? wanted : 'overview'
  const outcome = record?.review?.outcome ?? decision?.final_outcome ?? decision?.decision

  const headline = !decision
    ? null
    : pending
      ? `Waiting for a person: ${decision.escalation_reason ?? 'a rule required it'}.`
      : record?.review
        ? `${outcome === 'approved' ? 'Approved' : 'Refused'} by ${record.review.reviewer} after review.`
        : decision.summary

  return (
    <>
      <nav className="mb-3 flex items-center gap-1 text-[13px] text-muted" aria-label="Breadcrumb">
        <Link to={pending ? '/app/review' : '/app/audits'} className="hover:text-ink">
          {pending ? 'Review inbox' : 'Audits'}
        </Link>
        <ChevronRight size={13} />
        <span className="text-soft">{app?.applicant_id ?? '...'}</span>
        <CaseNav id={id} />
      </nav>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="display text-[34px] sm:text-[38px]">Applicant {app?.applicant_id ?? ''}</h1>
            {status && <StatusPill status={status} />}
          </div>
          {app && (
            <p className="mt-1.5 text-muted">
              {dm(Number(app.credit_amount))} over {String(app.duration_months)} months{purpose ? `, ${purpose.toLowerCase()}` : ''}
              {record && <span className="text-faint">, started {dateTime(record.started_at)}</span>}
            </p>
          )}
        </div>
        {finished && (
          <div className="flex flex-wrap gap-2">
            <a href={reportUrl(id)} className={buttonClass('secondary', 'sm')}>
              <FileText size={14} /> PDF report
            </a>
            <button onClick={() => show('documents')} className={buttonClass('secondary', 'sm')}>
              Letter
            </button>
          </div>
        )}
      </header>

      {/* While the agents work, the flow is the story; once closed, the verdict is. */}
      {!finished && (
        <Card className="px-3 pb-3 pt-4 sm:px-6">
          <Pipeline view={view} maxAttempts={schema?.max_attempts ?? 3} />
        </Card>
      )}

      {finished && score && decision && (
        <Card className="settle relative">
          <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto] md:items-center">
            <div>
              <p className="text-[13px] text-muted">Estimated risk of default</p>
              <p className={`num mt-1 text-[56px] font-semibold leading-none tracking-tighter sm:text-[64px] ${tone}`}>{pct(score.default_probability)}</p>
              <div className="mt-4">
                <RiskRuler value={score.default_probability} to={best && refused ? best.new_probability : undefined} threshold={score.threshold} compact />
              </div>
              <p className="num mt-1.5 text-[12px] text-muted">
                Threshold {pct(score.threshold)}
                {best && refused && <>, {pct(best.new_probability)} with the easiest path</>}
              </p>
            </div>
            <div className="min-w-0 md:border-l md:border-hairline md:pl-6">
              <p className="text-[12.5px] font-medium text-muted">{pending ? 'Escalated to a person' : record?.review ? 'Decided by a person' : 'Closed by the agents'}</p>
              <p className="mt-1 max-w-2xl text-[16px] font-medium leading-snug">{headline}</p>
              {refused && (
                <button onClick={() => show('recourse')} className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent-ink hover:underline">
                  {paths.length > 0 ? `${paths.length} verified way${paths.length > 1 ? 's' : ''} to approval` : 'Why no way to approval was found'}
                  <ChevronRight size={14} />
                </button>
              )}
              {decision.precedent_conflict && <p className="mt-2 text-[13px] text-caution">Consistency with past audits: {decision.precedent_conflict}.</p>}
            </div>
            {outcome && <Stamp decision={outcome} pending={pending} />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-2.5 sm:px-6">
            <PipelineStrip view={view} />
            <button onClick={() => setFlow((f) => !f)} className="inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink" aria-expanded={flow}>
              {flow ? 'Hide' : 'Show'} the agent flow
              <ChevronDown size={13} className={`transition-transform ${flow ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {flow && (
            <div className="settle border-t border-hairline px-3 pb-3 pt-4 sm:px-6">
              <Pipeline view={view} maxAttempts={schema?.max_attempts ?? 3} />
            </div>
          )}
        </Card>
      )}

      {failure && <p className="mt-4 rounded-control bg-negative/10 px-4 py-3 text-[13.5px] text-negative">The audit stopped on an error: {failure.message}</p>}

      {decision?.escalated && done && (
        <div className="mt-5">
          <ReviewPanel
            applicant={app?.applicant_id ?? ''}
            reason={decision.escalation_reason ?? 'a rule required it'}
            review={record?.review ?? null}
            onSend={async (o, who, why) => {
              const updated = await sendReview(id, o, who, why)
              setRecord(updated)
              setEvents(updated.events)
            }}
          />
        </div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Tabs<Tab> tabs={tabs} value={tab} onChange={(t) => show(t)} />
          <div className="mt-5 space-y-4">
            {tab === 'overview' && (
              <>
                {!score && !failure && (
                  <Card className="p-6">
                    <div className="skeleton h-12 w-40" />
                    <div className="skeleton mt-4 h-3" />
                    <p className="mt-4 text-[13.5px] text-muted">The Analyste-Dossier is checking the file before it is scored.</p>
                  </Card>
                )}
                {score && !finished && (
                  <Card className="settle relative overflow-hidden p-6">
                    <p className="text-[13px] text-muted">Estimated risk of default</p>
                    <p className={`num mt-1 text-[56px] font-semibold leading-none tracking-tighter ${tone}`}>{pct(score.default_probability)}</p>
                    <div className="mt-6">
                      <RiskRuler value={score.default_probability} threshold={score.threshold} margin={schema?.borderline_margin} />
                    </div>
                  </Card>
                )}
                {score && last('explanation') && (
                  <Card className="settle p-5 sm:p-6">
                    <h2 className="text-[15px] font-semibold">Why this score</h2>
                    <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-soft">{last('explanation')}</p>
                    <p className="mt-3 text-[12.5px] text-muted">
                      {scoreEvent?.mode === 'llm'
                        ? 'Written by the language model, accepted only after its factors and numbers were checked against SHAP.'
                        : 'Rule-based wording from the SHAP values.'}
                      {llmSteps > 0 && ` ${llmSteps} of ${events.length} steps of this audit were written by the language model.`}
                    </p>
                  </Card>
                )}
                {score && (
                  <Card>
                    <CardHeader title="From the average applicant to this one" aside="SHAP waterfall">
                      Each bar is how much one attribute moves the risk, starting from the average file
                    </CardHeader>
                    <div className="px-5 pb-4 pt-2">
                      <Waterfall score={score} />
                    </div>
                  </Card>
                )}
              </>
            )}

            {tab === 'recourse' && score && (
              <>
                <Card>
                  <CardHeader
                    title="Verified ways to approval"
                    aside={paths.length > 0 ? `${paths.length} after ${attempts.length} attempt${attempts.length > 1 ? 's' : ''}` : undefined}
                  >
                    Re-scored by the model and audited for realism and fairness
                  </CardHeader>
                  {paths.length > 0 && (
                    <ul className="divide-y divide-hairline">
                      {paths.map((cf, i) => (
                        <Path
                          key={i}
                          cf={cf}
                          from={score.default_probability}
                          threshold={score.threshold}
                          onShow={() => show('file', i)}
                          onTry={() => {
                            show('recourse', i, true)
                            setTimeout(() => document.getElementById('simulator')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
                          }}
                        />
                      ))}
                    </ul>
                  )}
                  {paths.length === 0 && (
                    <p className="px-5 py-5 text-soft">
                      {searching
                        ? 'The search is running.'
                        : `No realistic change brings this file under the threshold.${closest ? ` With every permitted change applied, the risk would still be ${pct(closest.new_probability)}.` : ''}`}
                    </p>
                  )}
                </Card>
                {app && schema && (
                  <section id="simulator" className="scroll-mt-20">
                    <Card>
                      <CardHeader title="What-if simulator">
                        {picked !== null && paths[picked] ? `Loaded with path ${picked + 1}. Move anything the applicant can change.` : 'Move anything the applicant can change and watch the model score again'}
                      </CardHeader>
                      <div className="p-5">
                        <WhatIf key={picked ?? -1} application={app} schema={schema} base={score} paths={paths} initial={picked !== null ? paths[picked] : undefined} />
                      </div>
                    </Card>
                  </section>
                )}
                {attempts.length > 0 && (
                  <Card>
                    <CardHeader title="Search attempts">The generator plans, the auditor rejects what is unrealistic or unfair, and the loop widens the search</CardHeader>
                    <ol className="divide-y divide-hairline">
                      {attempts.map((a, i) => (
                        <li key={a.seq} className="grid gap-x-4 gap-y-1 px-5 py-3.5 text-[13.5px] sm:grid-cols-[6rem_minmax(0,1fr)]">
                          <span className="font-medium">Attempt {i + 1}</span>
                          <span className="text-soft">
                            {a.reasoning}{' '}
                            <span className={verdicts[i]?.status === 'rejected' ? 'text-negative' : 'text-muted'}>{verdicts[i]?.message ?? 'Waiting for the auditor.'}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </Card>
                )}
              </>
            )}

            {tab === 'whatif' && score && app && schema && (
              <Card className="p-5">
                <WhatIf application={app} schema={schema} base={score} paths={paths} />
              </Card>
            )}

            {tab === 'fairness' && fairness && (
              <>
                <Card>
                  <CardHeader title="Flip test">The decision is computed again with one protected attribute changed and nothing else</CardHeader>
                  <div className="px-5 py-4">
                    <Pill tone={fairness.flip_test_passed ? 'positive' : 'negative'}>
                      {fairness.flip_test_passed ? 'Decision unchanged' : 'Decision changes with a protected attribute'}
                    </Pill>
                    <ul className="mt-3 divide-y divide-hairline">
                      {Object.entries(fairness.metrics)
                        .filter(([k]) => k.startsWith('flip_delta_'))
                        .map(([k, v]) => (
                          <li key={k} className="flex justify-between gap-4 py-2.5 text-[14px]">
                            <span>{PROTECTED_LABEL[k.replace('flip_delta_', '')] ?? k} changed</span>
                            <span className="num text-muted">
                              risk moves by {v >= 0 ? '+' : '−'}
                              {Math.abs(v * 100).toFixed(1)} points
                            </span>
                          </li>
                        ))}
                    </ul>
                    {fairness.verdict && <p className="mt-3 text-[13px] text-muted">Auditor's verdict: {fairness.verdict}</p>}
                  </div>
                </Card>
                <GroupFairness fairness={fairness} />
              </>
            )}

            {tab === 'file' && app && schema && (
              <Card>
                <CardHeader
                  title="Applicant file"
                  aside={
                    paths.length > 0 ? (
                      <span className="flex flex-wrap items-center gap-1">
                        {[null, ...paths.map((_, i) => i)].map((i) => (
                          <button
                            key={i ?? 'none'}
                            onClick={() => show('file', i, true)}
                            aria-pressed={picked === i}
                            className={`h-7 rounded-full px-3 text-[12.5px] transition ${
                              picked === i ? 'bg-ink text-canvas' : 'text-soft ring-1 ring-inset ring-hairline hover:bg-raised'
                            }`}
                          >
                            {i === null ? 'As submitted' : `With path ${i + 1}`}
                          </button>
                        ))}
                      </span>
                    ) : undefined
                  }
                >
                  {picked !== null && paths[picked]
                    ? `Path ${picked + 1} brings the risk from ${pct(score?.default_probability ?? 0)} to ${pct(paths[picked].new_probability)}`
                    : 'As submitted, with what each attribute allows'}
                </CardHeader>
                <div className="p-5">
                  <ApplicantFile application={app} schema={schema} path={picked !== null ? (paths[picked] ?? null) : null} />
                </div>
              </Card>
            )}

            {tab === 'timeline' && record && (
              <Card className="p-5">
                <Timeline events={events} startedAt={record.started_at} finishedAt={record.finished_at} />
              </Card>
            )}

            {tab === 'documents' && decision && done && <Documents id={id} decision={decision} />}
          </div>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader title="Agent activity" aside={!done ? <Pill tone="accent" live>Live</Pill> : `${events.length} steps`} />
            <div className="max-h-[560px] overflow-y-auto px-5 py-4">
              <Trail events={events} running={!done} />
            </div>
          </Card>
          {analysis && (
            <Card className="settle">
              <CardHeader title="File check" />
              <div className="px-5 py-4">
                <p className="text-[13.5px] text-soft">{analysis.note}</p>
                <div
                  className="mt-3 flex flex-wrap gap-1.5"
                  role="img"
                  aria-label={`${Math.round((analysis.peer_default_rate ?? 0) * analysis.peer_count)} of ${analysis.peer_count} similar past applicants defaulted`}
                >
                  {Array.from({ length: analysis.peer_count }, (_, i) => (
                    <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < Math.round((analysis.peer_default_rate ?? 0) * analysis.peer_count) ? 'bg-ink' : 'bg-hairline'}`} />
                  ))}
                </div>
                <p className="mt-1.5 text-[12px] text-muted">Similar past applicants. Dark: defaulted.</p>
                {analysis.precedents?.length > 0 && (
                  <div className="mt-4 border-t border-hairline pt-3">
                    <p className="text-[12.5px] font-medium text-soft">Similar files already audited</p>
                    <ul className="mt-1.5 space-y-1 text-[13px]">
                      {analysis.precedents.map((p) => (
                        <li key={p.run_id} className="flex justify-between gap-2">
                          <Link to={`/app/audit/${p.run_id}`} className="text-accent-ink hover:underline">
                            {p.applicant_id}
                          </Link>
                          <span className="num text-muted">
                            {similar(p.similarity)} similar, {p.final_outcome}
                            {p.reviewed ? ' by a reviewer' : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          )}
        </aside>
      </div>
    </>
  )
}
