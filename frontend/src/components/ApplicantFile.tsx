import { ArrowRight, Lock } from 'lucide-react'
import type { Counterfactual, LoanApplication, Schema } from '../types'

const RECOURSE: Record<string, string> = { request: 'Can change now', situation: 'Takes time', fixed: 'Cannot change' }

/** The applicant's file as the agents saw it, with the changes of one path highlighted. */
export function ApplicantFile({ application, schema, path }: { application: LoanApplication; schema: Schema; path?: Counterfactual | null }) {
  const changed = new Map((path?.changes ?? []).map((c) => [c.feature, c]))
  const groups: [string, typeof schema.features][] = []
  for (const f of schema.features) {
    const g = groups.find(([n]) => n === f.group)
    if (g) g[1].push(f)
    else groups.push([f.group, [f]])
  }
  const show = (name: string) => {
    const f = schema.features.find((x) => x.name === name)!
    const v = application[name]
    if (f.kind === 'categorical') return f.options.find((o) => o.value === String(v))?.label ?? String(v)
    if (f.kind === 'boolean') return v ? 'Yes' : 'No'
    return `${Number(v).toLocaleString('en-US')}${f.unit && !f.unit.startsWith('level') ? ` ${f.unit}` : ''}`
  }

  return (
    <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
      {groups.map(([name, fields]) => (
        <section key={name}>
          <h3 className="mb-1 text-[12.5px] font-medium text-muted">{name}</h3>
          <dl className="divide-y divide-hairline">
            {fields.map((f) => {
              const c = changed.get(f.name)
              return (
                <div key={f.name} className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-3 py-2 text-[13.5px] ${c ? '-mx-2 rounded-md bg-positive/[0.07] px-2' : ''}`}>
                  <dt className="flex items-center gap-1.5 text-soft">
                    {f.label}
                    {f.protected && (
                      <span title="Protected attribute: never used in a recommendation" className="text-caution">
                        <Lock size={11} />
                      </span>
                    )}
                  </dt>
                  <dd className="min-w-0 text-right">
                    {c ? (
                      <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <span className="text-muted line-through decoration-faint">{c.from_label || show(f.name)}</span>
                        <ArrowRight size={12} className="text-positive" />
                        <span className="font-semibold text-positive">{c.to_label || String(c.to_value)}</span>
                      </span>
                    ) : (
                      <span className="font-medium">{show(f.name)}</span>
                    )}
                    <span className="block text-[11px] text-faint">{RECOURSE[f.recourse]}</span>
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>
      ))}
    </div>
  )
}
