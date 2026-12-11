import { Check, ChevronDown, ChevronUp, Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAudits } from '../lib/hooks'
import { buttonClass } from './ui'

/** Previous and next audit (J and K), and a button that copies the link to this case. */
export function CaseNav({ id }: { id: string }) {
  const { audits } = useAudits()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const list = audits ?? []
  const i = list.findIndex((a) => a.run_id === id)
  const prev = i > 0 ? list[i - 1] : null
  const next = i >= 0 && i < list.length - 1 ? list[i + 1] : null

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : document.body
      if (e.ctrlKey || e.metaKey || e.altKey || el.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      if (e.key === 'k' && prev) navigate(`/app/audit/${prev.run_id}`)
      if (e.key === 'j' && next) navigate(`/app/audit/${next.run_id}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prev, next, navigate])

  const copy = () => {
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      })
      .catch(() => {})
  }

  return (
    <div className="ml-auto flex items-center gap-1">
      <button onClick={copy} className={buttonClass('ghost', 'sm')} title="Copy the link to this case">
        {copied ? <Check size={14} className="text-positive" /> : <Link2 size={14} />}
        <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy link'}</span>
      </button>
      {i >= 0 && list.length > 1 && (
        <>
          <span className="num ml-1 hidden px-1 text-[12.5px] text-muted sm:inline">
            {i + 1} of {list.length}
          </span>
          <button
            onClick={() => prev && navigate(`/app/audit/${prev.run_id}`)}
            disabled={!prev}
            className={buttonClass('ghost', 'sm')}
            aria-label="Newer audit"
            title={prev ? `${prev.applicant_id} (K)` : undefined}
          >
            <ChevronUp size={15} />
          </button>
          <button
            onClick={() => next && navigate(`/app/audit/${next.run_id}`)}
            disabled={!next}
            className={buttonClass('ghost', 'sm')}
            aria-label="Older audit"
            title={next ? `${next.applicant_id} (J)` : undefined}
          >
            <ChevronDown size={15} />
          </button>
        </>
      )}
    </div>
  )
}
