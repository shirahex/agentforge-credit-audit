import { ChevronDown, Sparkles, Wrench } from 'lucide-react'
import type { AgentEvent } from '../types'
import { agentOf } from './agents'

const RING: Record<AgentEvent['status'], string> = {
  completed: 'bg-surface text-ink ring-hairline',
  finished: 'bg-ink text-canvas ring-ink',
  rejected: 'bg-negative/10 text-negative ring-negative/30',
  escalated: 'bg-caution/12 text-caution ring-caution/30',
  error: 'bg-negative/10 text-negative ring-negative/30',
}
const LABEL: Partial<Record<AgentEvent['status'], string>> = { rejected: 'Rejected', escalated: 'Escalated', error: 'Error' }

function value(v: unknown): string {
  if (Array.isArray(v)) return v.join(', ')
  if (v && typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

/** Every agent step with its reasoning and tool calls: the audit trail of one file. */
export function Trail({ events, running }: { events: AgentEvent[]; running: boolean }) {
  if (events.length === 0)
    return (
      <div className="flex items-center gap-3 text-[13.5px] text-muted">
        {running && <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />}
        {running ? 'The Analyste-Dossier is reading the file.' : 'No step recorded.'}
      </div>
    )
  const start = new Date(events[0].ts).getTime()
  return (
    <ol className="relative space-y-4 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-hairline">
      {events.map((e, i) => {
        const a = agentOf(e.node)
        const Icon = a.icon
        const last = i === events.length - 1
        return (
          <li key={e.seq} className="settle relative pl-11">
            <span className={`absolute left-0 top-0 flex h-[31px] w-[31px] items-center justify-center rounded-full ring-1 ${RING[e.status]}`}>
              <Icon size={15} strokeWidth={1.9} />
            </span>
            <details className="group">
              <summary className="-mx-2 rounded-control px-2 py-1 transition-colors hover:bg-raised">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-[13.5px] font-medium">{a.name}</span>
                  <span className="num shrink-0 text-[11.5px] text-faint">+{((new Date(e.ts).getTime() - start) / 1000).toFixed(1)} s</span>
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-muted">{e.message}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                  {LABEL[e.status] && (
                    <span className={`rounded px-1.5 py-px font-medium ${e.status === 'escalated' ? 'bg-caution/12 text-caution' : 'bg-negative/10 text-negative'}`}>
                      {LABEL[e.status]}
                    </span>
                  )}
                  <span className={`inline-flex items-center gap-1 rounded px-1.5 py-px ${e.mode === 'llm' ? 'bg-accent-wash text-accent-ink' : 'bg-canvas text-muted'}`}>
                    {e.mode === 'llm' && <Sparkles size={10} />}
                    {e.mode === 'llm' ? 'Language model' : 'Rules'}
                  </span>
                  {e.tool_calls.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-canvas px-1.5 py-px text-muted">
                      <Wrench size={10} /> {e.tool_calls.length}
                    </span>
                  )}
                  <ChevronDown size={13} className="ml-auto text-faint transition-transform group-open:rotate-180" />
                </span>
              </summary>
              <div className="mt-2 space-y-2.5 rounded-control border border-hairline bg-canvas p-3 text-[12.5px]">
                {e.reasoning && <p className="leading-relaxed text-soft">{e.reasoning}</p>}
                {e.tool_calls.map((t, k) => (
                  <div key={k} className="rounded-md bg-surface p-2.5 ring-1 ring-hairline">
                    <p className="flex items-center justify-between gap-2">
                      <code className="break-all font-mono text-[12px] font-medium text-accent-ink">{t.name}()</code>
                      <span className="num shrink-0 text-faint">{t.duration_ms < 1 ? '<1' : t.duration_ms.toFixed(0)} ms</span>
                    </p>
                    {Object.keys(t.arguments).length > 0 && (
                      <dl className="mt-1.5 space-y-0.5 text-muted">
                        {Object.entries(t.arguments).map(([k2, v]) => (
                          <div key={k2} className="flex gap-2">
                            <dt className="shrink-0 text-faint">{k2}</dt>
                            <dd className="min-w-0 break-words">{value(v)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {t.result && <p className="mt-1.5 border-t border-hairline pt-1.5 text-soft">{t.result}</p>}
                  </div>
                ))}
              </div>
            </details>
            {last && running && <span className="mt-2 block h-1 w-16 overflow-hidden rounded-full bg-hairline"><span className="skeleton block h-1 w-full" /></span>}
          </li>
        )
      })}
    </ol>
  )
}
