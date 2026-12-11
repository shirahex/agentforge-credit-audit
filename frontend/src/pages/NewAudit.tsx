import { ArrowRight, Layers, Loader2, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, PageHeader, Pill, buttonClass } from '../components/ui'
import { getSamples, getSchema, scoreFile, startAudit } from '../lib/api'
import { pct } from '../lib/format'
import { useQuota, useTitle } from '../lib/hooks'
import { useToast } from '../lib/toast'
import type { FeatureSpec, LoanApplication, Sample, Schema, ScoreResult, Value } from '../types'

const CONTROL =
  'h-9 w-full rounded-control border bg-surface px-3 text-[14px] text-ink transition-colors hover:border-faint focus:outline-none disabled:opacity-60'

const ROUTE_TONE: Record<string, string> = {
  terms: 'bg-positive',
  second_attempt: 'bg-accent',
  approved: 'bg-positive',
  borderline: 'bg-caution',
  sensitive: 'bg-caution',
  no_path: 'bg-negative',
}

const newReference = () => `NEW-${Math.floor(1000 + Math.random() * 9000)}`

/** A value as the form shows it: the option label for a choice, Yes or No, or the number with its unit. */
function shown(spec: FeatureSpec, v: Value): string {
  if (spec.kind === 'categorical') return spec.options.find((o) => o.value === String(v))?.label ?? String(v)
  if (spec.kind === 'boolean') return v ? 'Yes' : 'No'
  return `${v}${spec.unit && !spec.unit.startsWith('level') ? ` ${spec.unit}` : ''}`
}

function rangeError(spec: FeatureSpec, raw: string): string | null {
  if (spec.kind !== 'numeric') return null
  if (raw.trim() === '') return 'Enter a number.'
  const n = Number(raw)
  if (!Number.isFinite(n)) return 'Enter a number.'
  if (spec.min !== null && n < spec.min) return `At least ${spec.min}.`
  if (spec.max !== null && n > spec.max) return `At most ${spec.max}.`
  return null
}

function Field({
  spec,
  value,
  draft,
  original,
  error,
  onChange,
  onDraft,
}: {
  spec: FeatureSpec
  value: Value
  draft: string | undefined
  original: Value | undefined
  error: string | null
  onChange: (v: Value) => void
  onDraft: (raw: string) => void
}) {
  const id = `f-${spec.name}`
  const changed = original !== undefined && String(original) !== String(value)
  const border = error ? 'border-negative focus:border-negative' : changed ? 'border-accent/50 focus:border-accent' : 'border-hairline focus:border-accent'
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] text-soft">
        <span className="flex items-center gap-1.5">
          {changed && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
          {spec.label}
        </span>
        {spec.protected && (
          <span className="rounded bg-caution/12 px-1.5 text-[11px] font-medium text-caution" title="Never changed by the agents, used only for the fairness tests">
            Protected
          </span>
        )}
      </label>
      {spec.kind === 'categorical' && (
        <select id={id} className={`${CONTROL} ${border}`} value={String(value)} onChange={(e) => onChange(e.target.value)}>
          {spec.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
      {spec.kind === 'numeric' && (
        <div className="relative">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`${CONTROL} ${border} num ${spec.unit && !spec.unit.startsWith('level') ? 'pr-16' : ''}`}
            value={draft ?? String(value)}
            min={spec.min ?? undefined}
            max={spec.max ?? undefined}
            onChange={(e) => onDraft(e.target.value)}
          />
          {spec.unit && !spec.unit.startsWith('level') && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-faint">{spec.unit}</span>
          )}
        </div>
      )}
      {spec.kind === 'boolean' && (
        <button id={id} type="button" role="switch" aria-checked={Boolean(value)} onClick={() => onChange(!value)} className="flex h-9 items-center gap-3">
          <span className={`relative h-5 w-9 rounded-full transition-colors ${value ? 'bg-accent' : 'bg-hairline'}`}>
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${value ? 'translate-x-[18px]' : 'translate-x-0.5'}`}
            />
          </span>
          <span className="text-[14px]">{value ? 'Yes' : 'No'}</span>
        </button>
      )}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-[12px] text-negative">
          {error}
        </p>
      ) : (
        changed && <p className="mt-1 truncate text-[12px] text-muted">Sample: {shown(spec, original as Value)}</p>
      )}
    </div>
  )
}

/** Score of the file as it is typed, from the model alone, before any agent runs. */
function Preview({ score, base, loading }: { score: ScoreResult | null; base: ScoreResult | null; loading: boolean }) {
  if (!score) return <div className="skeleton h-16" />
  const refused = score.decision === 'refused'
  const tone = refused ? 'text-negative' : 'text-positive'
  const delta = base ? (score.default_probability - base.default_probability) * 100 : 0
  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[12.5px] text-muted">Model score, before the audit</p>
          <p className={`num text-[40px] font-semibold leading-none tracking-tight ${tone}`}>{pct(score.default_probability)}</p>
        </div>
        <div className="pb-1 text-right">
          {loading && <Loader2 size={14} className="ml-auto animate-spin text-faint" />}
          <p className={`text-[14px] font-semibold ${tone}`}>{refused ? 'Would be refused' : 'Would be approved'}</p>
          <p className="num text-[12.5px] text-muted">threshold {pct(score.threshold)}</p>
        </div>
      </div>
      {base && Math.abs(delta) >= 0.5 && (
        <p className={`num mt-1 text-[12.5px] ${delta > 0 ? 'text-negative' : 'text-positive'}`}>
          {delta > 0 ? '+' : '−'}
          {Math.abs(delta).toFixed(0)} points against the sample file
        </p>
      )}
      <div className="relative mt-3 h-2 rounded-full bg-hairline">
        <span
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${refused ? 'bg-negative' : 'bg-positive'}`}
          style={{ width: `${score.default_probability * 100}%` }}
        />
        <span className="absolute -top-1 h-4 w-0.5 rounded bg-ink" style={{ left: `${score.threshold * 100}%` }} />
      </div>
      <ul className="mt-4 space-y-1.5 text-[13px]">
        {score.top_factors.slice(0, 3).map((f) => (
          <li key={f.feature} className="flex justify-between gap-3">
            <span className="truncate text-soft">
              {f.label}: <span className="text-muted">{f.value_label}</span>
            </span>
            <span className={`num shrink-0 font-medium ${f.contribution > 0 ? 'text-negative' : 'text-positive'}`}>
              {f.contribution > 0 ? '+' : '−'}
              {Math.abs(f.contribution).toFixed(2)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function NewAudit() {
  useTitle('New audit')
  const navigate = useNavigate()
  const toast = useToast()
  const [quota, refreshQuota] = useQuota()
  const [batch, setBatch] = useState(false)
  const [confirmBatch, setConfirmBatch] = useState(false)
  const [schema, setSchema] = useState<Schema | null>(null)
  const [samples, setSamples] = useState<Sample[]>([])
  const [tag, setTag] = useState<string | null>(null)
  const [form, setForm] = useState<LoanApplication | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [score, setScore] = useState<ScoreResult | null>(null)
  const [base, setBase] = useState<ScoreResult | null>(null)
  const [scoring, setScoring] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined)

  const sample = samples.find((s) => s.tag === tag) ?? null
  const [origin, setOrigin] = useState<Sample | null>(null)

  function pick(s: Sample) {
    setTag(s.tag)
    setOrigin(s)
    setForm(s.application)
    setDrafts({})
    setBase(null)
    setError(null)
  }

  useEffect(() => {
    Promise.all([getSchema(), getSamples()])
      .then(([sc, sa]) => {
        setSchema(sc)
        setSamples(sa)
        if (sa[0]) {
          setTag(sa[0].tag)
          setOrigin(sa[0])
          setForm(sa[0].application)
        }
      })
      .catch(() => setError('The applicant form could not be loaded because the audit service does not answer. It reconnects on its own.'))
  }, [])

  const errors = useMemo(() => {
    const out: Record<string, string> = {}
    for (const f of schema?.features ?? []) {
      if (drafts[f.name] === undefined) continue
      const e = rangeError(f, drafts[f.name])
      if (e) out[f.name] = e
    }
    return out
  }, [drafts, schema])
  const invalid = Object.keys(errors).length > 0

  useEffect(() => {
    if (!form || invalid) return
    clearTimeout(debounce.current)
    setScoring(true)
    debounce.current = setTimeout(() => {
      scoreFile(form)
        .then((r) => {
          setScore(r)
          setBase((b) => b ?? r)
        })
        .catch(() => {})
        .finally(() => setScoring(false))
    }, 220)
    return () => clearTimeout(debounce.current)
  }, [form, invalid])

  const groups = useMemo(() => {
    const out: [string, FeatureSpec[]][] = []
    for (const f of schema?.features ?? []) {
      const g = out.find(([name]) => name === f.group)
      if (g) g[1].push(f)
      else out.push([f.group, [f]])
    }
    return out
  }, [schema])

  const changes = origin && form ? (schema?.features ?? []).filter((f) => String(origin.application[f.name]) !== String(form[f.name])).length : 0

  function set(name: string, v: Value) {
    if (!form) return
    const fresh = tag !== null
    setForm({ ...form, [name]: v, applicant_id: fresh ? newReference() : form.applicant_id })
    setTag(null)
  }

  /** Starts the six sample files one after another, a little apart to spare the model's rate limit. */
  async function runAll() {
    setConfirmBatch(false)
    setBatch(true)
    let started = 0
    for (const s of samples) {
      try {
        await startAudit(s.application)
        started += 1
        if (started === 1) navigate('/app/audits')
      } catch (err) {
        toast({ tone: 'negative', title: `${s.application.applicant_id} was not started`, body: err instanceof Error ? err.message : 'The audit service did not answer.' })
        if (err instanceof Error && err.message.includes('limit')) break
      }
      await new Promise((r) => setTimeout(r, 1500))
    }
    if (started) toast({ tone: 'info', title: `${started} audits started`, body: 'A notification appears as each one closes.' })
    setBatch(false)
    refreshQuota()
  }

  async function run(e?: React.FormEvent) {
    e?.preventDefault()
    if (!form || invalid) return
    setBusy(true)
    setError(null)
    try {
      navigate(`/app/audit/${await startAudit(form)}`)
    } catch (err) {
      setError(`The audit could not start. ${err instanceof Error ? err.message : ''}`)
      setBusy(false)
      refreshQuota()
    }
  }

  const outOfQuota = quota !== null && quota.remaining === 0
  const runLabel = busy ? (
    <>
      <Loader2 size={15} className="animate-spin" /> Starting the agents
    </>
  ) : (
    <>
      Run the five agents <ArrowRight size={15} />
    </>
  )

  return (
    <>
      <PageHeader
        title="New audit"
        sub="Start from one of six real applicants of the held-out test set, or edit any field. The score updates as you type; the five agents run when you submit."
        actions={quota && <Pill tone={quota.remaining > 0 ? 'muted' : 'caution'}>{quota.remaining} of {quota.limit} demo audits left this hour</Pill>}
      />
      {error && (
        <p role="alert" className="mb-6 rounded-control bg-negative/10 px-4 py-3 text-[13.5px] text-negative">
          {error}
        </p>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">1. Pick a sample file</h2>
        {confirmBatch ? (
          <span className="settle flex flex-wrap items-center gap-2 text-[13px] text-soft">
            Start all {samples.length} audits{quota ? `, using ${Math.min(samples.length, quota.remaining)} of your ${quota.remaining} left` : ''}?
            <button onClick={runAll} className={buttonClass('primary', 'sm')}>
              Start them
            </button>
            <button onClick={() => setConfirmBatch(false)} className={buttonClass('ghost', 'sm')}>
              Cancel
            </button>
          </span>
        ) : (
          <button onClick={() => setConfirmBatch(true)} disabled={batch || samples.length === 0 || outOfQuota} className={buttonClass('secondary', 'sm')}>
            {batch ? <Loader2 size={13} className="animate-spin" /> : <Layers size={13} />} Run all six
          </button>
        )}
      </div>
      <section aria-label="Sample files" className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {samples.length === 0 && !error && [0, 1, 2].map((i) => <div key={i} className="skeleton h-[92px]" />)}
        {samples.map((s) => {
          const on = s.tag === tag
          return (
            <button
              key={s.tag}
              type="button"
              onClick={() => pick(s)}
              aria-pressed={on}
              className={`group relative overflow-hidden rounded-panel border p-4 text-left transition ${
                on ? 'border-accent bg-surface shadow-lift ring-1 ring-accent' : 'border-hairline bg-surface/70 hover:-translate-y-px hover:bg-surface hover:shadow-lift'
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[14px] font-medium">
                  <span className={`h-2 w-2 rounded-full ${ROUTE_TONE[s.tag] ?? 'bg-faint'}`} />
                  {s.title}
                </span>
                <span className="num font-mono text-[11.5px] text-faint">{s.application.applicant_id}</span>
              </span>
              <span className="mt-1.5 block text-[13px] leading-snug text-muted">{s.description}</span>
            </button>
          )
        })}
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form id="applicant-form" onSubmit={run} className="space-y-4" noValidate>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-[15px] font-semibold">2. Check or edit the file</h2>
            {changes > 0 && origin && (
              <span className="flex items-center gap-2 text-[13px] text-muted">
                {changes} change{changes > 1 ? 's' : ''} from {origin.application.applicant_id}
                <button type="button" onClick={() => pick(origin)} className={buttonClass('ghost', 'sm')}>
                  <RotateCcw size={13} /> Reset
                </button>
              </span>
            )}
          </div>
          {!form && !error && <div className="skeleton h-64" />}
          {form && (
            <Card className="p-5">
              <label htmlFor="f-ref" className="mb-1.5 block text-[13px] text-soft">
                File reference
              </label>
              <input
                id="f-ref"
                className={`${CONTROL} max-w-xs border-hairline font-mono focus:border-accent`}
                value={form.applicant_id}
                maxLength={24}
                onChange={(e) => setForm({ ...form, applicant_id: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'NEW' })}
              />
              <p className="mt-1 text-[12px] text-muted">Shown in the audit list, the report and the letter.{sample ? ' Editing a field gives the file a new reference.' : ''}</p>
            </Card>
          )}
          {form &&
            groups.map(([name, fields]) => (
              <Card key={name}>
                <fieldset className="p-5">
                  <legend className="sr-only">{name}</legend>
                  <h3 className="mb-4 text-[14px] font-semibold">{name}</h3>
                  <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2 xl:grid-cols-3">
                    {fields.map((f) => (
                      <Field
                        key={f.name}
                        spec={f}
                        value={form[f.name]}
                        draft={drafts[f.name]}
                        original={origin?.application[f.name]}
                        error={errors[f.name] ?? null}
                        onChange={(v) => set(f.name, v)}
                        onDraft={(raw) => {
                          setDrafts((d) => ({ ...d, [f.name]: raw }))
                          if (!rangeError(f, raw)) set(f.name, Number(raw))
                        }}
                      />
                    ))}
                  </div>
                </fieldset>
              </Card>
            ))}
        </form>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <Preview score={score} base={changes > 0 ? base : null} loading={scoring} />
            {invalid && <p className="mt-4 text-[12.5px] text-negative">Fix the highlighted fields to score the file.</p>}
            <button form="applicant-form" type="submit" disabled={!form || busy || invalid || outOfQuota} className={`${buttonClass('primary')} mt-5 hidden h-10 w-full lg:inline-flex`}>
              {runLabel}
            </button>
            {outOfQuota && <p className="mt-3 text-[12.5px] text-caution">The demo limit for this hour is reached. Past audits stay open to read.</p>}
            <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
              The audit explains the score, searches for a realistic way to approval when the file is refused, tests the decision for fairness and writes
              the report and the applicant letter. It takes about half a minute.
            </p>
          </Card>
        </aside>
      </div>

      {/* Phones and tablets: the score and the button stay at hand under the long form. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-canvas/95 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-[1240px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11.5px] text-muted">Model score</p>
            <p className={`num text-[20px] font-semibold leading-tight ${score?.decision === 'refused' ? 'text-negative' : 'text-positive'}`}>
              {score ? pct(score.default_probability) : '...'}
              {score && <span className="ml-2 text-[12.5px] font-medium">{score.decision === 'refused' ? 'Would be refused' : 'Would be approved'}</span>}
            </p>
          </div>
          <button form="applicant-form" type="submit" disabled={!form || busy || invalid || outOfQuota} className={`${buttonClass('primary')} h-10`}>
            {runLabel}
          </button>
        </div>
      </div>
      <div className="h-16 lg:hidden" aria-hidden="true" />
    </>
  )
}
