import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { AgentEvent } from '../types'
import { AGENT, LANES } from './agents'

const BAR: Record<AgentEvent['status'], string> = {
  completed: 'bg-ink',
  finished: 'bg-ink',
  rejected: 'bg-negative',
  escalated: 'bg-caution',
  error: 'bg-negative',
}

/** Gantt view of the run: when each agent worked, for how long, and where the loop went back. */
export function Timeline({ events, startedAt, finishedAt }: { events: AgentEvent[]; startedAt: string; finishedAt: string | null }) {
  const [hover, setHover] = useState<number | null>(null)
  if (events.length === 0) return <p className="text-[13.5px] text-muted">The timeline fills in as the agents work.</p>
  const t0 = new Date(startedAt).getTime()
  const ends = events.map((e) => new Date(e.ts).getTime())
  const t1 = Math.max(finishedAt ? new Date(finishedAt).getTime() : 0, ...ends, t0 + 1000)
  const span = t1 - t0
  const bars = events
    .filter((e) => e.node !== 'system')
    .map((e) => {
      const i = events.indexOf(e)
      const start = i === 0 ? t0 : ends[i - 1]
      return { e, start, end: Math.max(ends[i], start + span * 0.006) }
    })
  const llm = events.filter((e) => e.mode === 'llm').length
  const ticks = Array.from({ length: 5 }, (_, i) => (span / 1000) * (i / 4))
  const shown = hover !== null ? bars.find((b) => b.e.seq === hover) : null

  return (
    <div>
      <div className="mb-5 grid grid-cols-3 gap-3">
        {[
          ['Total time', `${(span / 1000).toFixed(1)} s`],
          ['Agent steps', String(bars.length)],
          ['Written by the model', `${llm} of ${events.length}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-control bg-canvas px-4 py-3">
            <p className="text-[12px] text-muted">{k}</p>
            <p className="num text-[18px] font-semibold">{v}</p>
          </div>
        ))}
      </div>
      <div className="relative">
        {LANES.map((lane) => {
          const a = AGENT[lane]
          const Icon = a.icon
          return (
            <div key={lane} className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-center border-b border-hairline py-2 last:border-0">
              <span className="flex items-center gap-2 text-[12.5px] text-soft">
                <Icon size={14} className="text-muted" /> {a.short}
              </span>
              <span className="relative h-7 rounded bg-canvas">
                {bars
                  .filter((b) => b.e.node === lane)
                  .map((b) => (
                    <button
                      key={b.e.seq}
                      onMouseEnter={() => setHover(b.e.seq)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(b.e.seq)}
                      onBlur={() => setHover(null)}
                      aria-label={`${a.name}: ${b.e.message}`}
                      className={`absolute inset-y-1 rounded-[4px] transition-opacity ${BAR[b.e.status]} ${hover !== null && hover !== b.e.seq ? 'opacity-35' : ''}`}
                      style={{ left: `${((b.start - t0) / span) * 100}%`, width: `${((b.end - b.start) / span) * 100}%` }}
                    >
                      {b.e.mode === 'llm' && <Sparkles size={10} className="absolute right-1 top-1/2 -translate-y-1/2 text-white/80" />}
                    </button>
                  ))}
              </span>
            </div>
          )
        })}
        <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] pt-1.5">
          <span />
          <span className="num relative h-4 text-[11px] text-faint">
            {ticks.map((t, i) => (
              <span key={i} className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" style={{ left: `${(i / 4) * 100}%` }}>
                {t.toFixed(0)} s
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className="mt-4 min-h-[3.5rem] rounded-control border border-hairline px-4 py-2.5 text-[13px]">
        {shown ? (
          <>
            <p className="font-medium">
              {AGENT[shown.e.node]?.name}, {((shown.end - shown.start) / 1000).toFixed(1)} s, {shown.e.mode === 'llm' ? 'language model' : 'rules'}
            </p>
            <p className="text-muted">{shown.e.message}</p>
          </>
        ) : (
          <p className="text-muted">
            Point at a bar to see the step. Black: completed, red: rejected by the auditor, amber: escalated. The sparkle marks steps written by the language
            model.
          </p>
        )}
      </div>
    </div>
  )
}
