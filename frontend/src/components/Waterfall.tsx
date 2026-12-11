import { useState } from 'react'
import { pct } from '../lib/format'
import type { ScoreResult } from '../types'

const logit = (p: number) => Math.log(p / (1 - p))
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))

interface Step {
  key: string
  label: string
  detail: string
  from: number
  to: number
  kind: 'base' | 'up' | 'down' | 'final'
}

/** SHAP waterfall: from the average applicant's risk to this applicant's, one factor at a time. */
export function Waterfall({ score }: { score: ScoreResult }) {
  const [hover, setHover] = useState<string | null>(null)
  const base = Math.min(0.99, Math.max(0.01, score.base_probability || 0.3))
  const final = score.default_probability
  const steps: Step[] = [{ key: 'base', label: 'Average applicant', detail: 'Model output before any attribute', from: 0, to: base, kind: 'base' }]
  let x = logit(base)
  for (const f of score.top_factors) {
    const from = sigmoid(x)
    x += f.contribution
    steps.push({ key: f.feature, label: f.label, detail: f.value_label, from, to: sigmoid(x), kind: f.contribution > 0 ? 'up' : 'down' })
  }
  const rest = logit(Math.min(0.999, Math.max(0.001, final))) - x
  if (Math.abs(rest) > 0.005) {
    const from = sigmoid(x)
    steps.push({ key: 'rest', label: 'All other attributes', detail: 'Their effects together', from, to: final, kind: rest > 0 ? 'up' : 'down' })
  }
  steps.push({ key: 'final', label: 'This applicant', detail: score.decision === 'refused' ? 'Refused' : 'Approved', from: 0, to: final, kind: 'final' })

  const max = Math.min(1, Math.max(...steps.map((s) => Math.max(s.from, s.to)), score.threshold) * 1.12 + 0.02)
  const at = (p: number) => `${(p / max) * 100}%`
  const color = (s: Step) =>
    s.kind === 'up' ? 'bg-negative' : s.kind === 'down' ? 'bg-positive' : s.kind === 'base' ? 'bg-faint' : score.decision === 'refused' ? 'bg-ink' : 'bg-ink'

  return (
    <div>
      <div className="relative">
        <span
          className="pointer-events-none absolute inset-y-0 z-10 border-l-2 border-dashed border-ink/50"
          style={{ left: `calc(11rem + (100% - 11rem - 4rem) * ${score.threshold / max})` }}
        >
          <span className="absolute -top-5 -translate-x-1/2 whitespace-nowrap rounded bg-ink px-1.5 py-px text-[10.5px] font-medium text-canvas">
            threshold {pct(score.threshold)}
          </span>
        </span>
        <ul className="space-y-1 pt-5">
          {steps.map((s) => {
            const lo = Math.min(s.from, s.to)
            const hi = Math.max(s.from, s.to)
            const delta = (s.to - s.from) * 100
            const on = hover === s.key
            return (
              <li
                key={s.key}
                onMouseEnter={() => setHover(s.key)}
                onMouseLeave={() => setHover(null)}
                className={`grid grid-cols-[11rem_minmax(0,1fr)_4rem] items-center rounded-md py-1.5 transition-colors ${on ? 'bg-raised' : ''} ${
                  s.kind === 'final' ? 'mt-2 border-t border-hairline pt-3' : ''
                }`}
              >
                <span className="min-w-0 pl-1 pr-3">
                  <span className={`block truncate text-[13px] ${s.kind === 'final' || s.kind === 'base' ? 'font-semibold' : 'font-medium'}`}>{s.label}</span>
                  <span className="block truncate text-[11.5px] text-muted">{s.detail}</span>
                </span>
                <span className="relative h-6">
                  <span
                    className={`absolute inset-y-1 rounded-[4px] transition-all duration-700 ${color(s)} ${on ? 'opacity-100' : 'opacity-85'}`}
                    style={{ left: at(lo), width: `max(3px, ${((hi - lo) / max) * 100}%)` }}
                  />
                  {(s.kind === 'up' || s.kind === 'down') && (
                    <span className="absolute inset-y-0 w-px bg-hairline" style={{ left: at(s.from) }} />
                  )}
                </span>
                <span
                  className={`num pr-1 text-right text-[12.5px] font-semibold ${
                    s.kind === 'up' ? 'text-negative' : s.kind === 'down' ? 'text-positive' : 'text-ink'
                  }`}
                >
                  {s.kind === 'base' || s.kind === 'final' ? pct(s.to) : `${delta >= 0 ? '+' : '−'}${Math.abs(delta).toFixed(1)}`}
                </span>
              </li>
            )
          })}
        </ul>
      </div>
      <p className="mt-3 text-[12px] text-muted">
        Exact TreeSHAP contributions, added in log-odds and shown in percentage points of risk. Red raises the risk, green lowers it.
      </p>
    </div>
  )
}
