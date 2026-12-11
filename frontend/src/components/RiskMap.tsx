import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { pct } from '../lib/format'
import { auditStatus } from '../lib/status'
import type { AuditSummary } from '../types'

const DOT = { approved: 'bg-positive', refused: 'bg-negative', review: 'bg-caution', running: 'bg-accent', error: 'bg-faint' }
const GAP = 2.6 // minimum horizontal distance between two dots on one row, in % of the width
const ROW = 15 // px between rows

/** Every audited file on the 0 to 100% risk scale, against the refusal threshold. */
export function RiskMap({ audits, threshold, margin = 0.02 }: { audits: AuditSummary[]; threshold: number; margin?: number }) {
  const navigate = useNavigate()
  const [hover, setHover] = useState<string | null>(null)

  // Dots that would overlap stack upwards (a simple beeswarm).
  const dots = useMemo(() => {
    const scored = audits.filter((a): a is AuditSummary & { default_probability: number } => a.default_probability !== null)
    const sorted = [...scored].sort((a, b) => a.default_probability - b.default_probability)
    const lastOnRow: number[] = []
    return sorted.map((a) => {
      const x = a.default_probability * 100
      let row = lastOnRow.findIndex((last) => x - last >= GAP)
      if (row < 0) row = lastOnRow.length
      lastOnRow[row] = x
      return { a, x, row, status: auditStatus(a) }
    })
  }, [audits])

  const rows = Math.max(1, ...dots.map((d) => d.row + 1))
  const height = rows * ROW + 26 + 18
  const shown = dots.find((d) => d.a.run_id === hover)
  const above = dots.filter((d) => d.a.default_probability >= threshold).length

  return (
    <div>
      <div className="relative" style={{ height }}>
        {/* Zones: approved, borderline band, refused. */}
        <div className="absolute inset-x-0 bottom-5 h-1.5 overflow-hidden rounded-full bg-negative/15">
          <div className="absolute inset-y-0 left-0 bg-positive/25" style={{ width: `${threshold * 100}%` }} />
          <div className="absolute inset-y-0 bg-caution/45" style={{ left: `${(threshold - margin) * 100}%`, width: `${margin * 200}%` }} />
        </div>
        <div className="absolute bottom-3 top-0 w-px bg-ink/50" style={{ left: `${threshold * 100}%` }}>
          <span className="absolute -top-0.5 left-1.5 whitespace-nowrap text-[11px] font-medium text-soft">Threshold {pct(threshold)}</span>
        </div>
        {dots.map((d) => (
          <button
            key={d.a.run_id}
            onClick={() => navigate(`/app/audit/${d.a.run_id}`)}
            onMouseEnter={() => setHover(d.a.run_id)}
            onMouseLeave={() => setHover((h) => (h === d.a.run_id ? null : h))}
            onFocus={() => setHover(d.a.run_id)}
            onBlur={() => setHover(null)}
            aria-label={`${d.a.applicant_id}, ${d.status.label}, risk ${pct(d.a.default_probability)}`}
            className={`settle absolute h-3 w-3 -translate-x-1/2 rounded-full ring-2 ring-surface transition-transform duration-150 hover:scale-150 focus-visible:scale-150 ${DOT[d.status.key]} ${
              hover && hover !== d.a.run_id ? 'opacity-40' : ''
            }`}
            style={{ left: `${d.x}%`, bottom: 26 + d.row * ROW, animationDelay: `${Math.min(600, d.row * 60 + d.x * 4)}ms` }}
          />
        ))}
        {shown && (
          <div
            className="fade-in pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] text-canvas shadow-lift"
            style={{
              left: `clamp(4.5rem, ${shown.x}%, calc(100% - 4.5rem))`,
              bottom: 26 + shown.row * ROW + 18,
            }}
          >
            <span className="font-semibold">{shown.a.applicant_id}</span>
            <span className="opacity-70">
              {' '}
              {shown.status.label}, risk {pct(shown.a.default_probability)}
            </span>
          </div>
        )}
        <div className="num absolute inset-x-0 bottom-0 flex justify-between text-[11px] text-faint" aria-hidden="true">
          {[0, 25, 50, 75, 100].map((t) => (
            <span key={t}>{t}%</span>
          ))}
        </div>
      </div>
      <p className="mt-3 text-[12.5px] text-muted">
        {dots.length === 0
          ? 'Scored files appear here as the audits run.'
          : `${above} of ${dots.length} scored file${dots.length === 1 ? '' : 's'} above the threshold. The amber band is the borderline zone sent to a person.`}
      </p>
    </div>
  )
}
