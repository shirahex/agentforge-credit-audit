import { CheckCircle2, CircleAlert, Info, X, XCircle } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

export interface Toast {
  id: number
  tone: 'positive' | 'negative' | 'caution' | 'info'
  title: string
  body?: string
  to?: string
}

const Ctx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {})
export const useToast = () => useContext(Ctx)

const ICON = { positive: CheckCircle2, negative: XCircle, caution: CircleAlert, info: Info }
const COLOR = { positive: 'text-positive', negative: 'text-negative', caution: 'text-caution', info: 'text-accent' }
const LIFE = 6500

let next = 1

/** One notification: closes itself after a while, but not while the pointer or the keyboard is on it. */
function Item({ t, close }: { t: Toast; close: (id: number) => void }) {
  const navigate = useNavigate()
  const [paused, setPaused] = useState(false)
  const left = useRef(LIFE)
  const { id } = t
  useEffect(() => {
    if (paused) return
    const start = Date.now()
    const timer = setTimeout(() => close(id), left.current)
    return () => {
      clearTimeout(timer)
      left.current = Math.max(1200, left.current - (Date.now() - start))
    }
  }, [paused, close, id])
  const onClose = () => close(id)
  const Icon = ICON[t.tone]
  return (
    <div
      className="settle pointer-events-auto flex gap-3 rounded-panel border border-hairline bg-surface p-3.5 shadow-lift"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon size={18} className={`mt-px shrink-0 ${COLOR[t.tone]}`} />
      <button
        className="min-w-0 flex-1 text-left"
        onClick={() => {
          if (t.to) navigate(t.to)
          onClose()
        }}
      >
        <p className="text-[13.5px] font-medium">{t.title}</p>
        {t.body && <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{t.body}</p>}
        {t.to && <p className="mt-1 text-[12.5px] font-medium text-accent-ink">Open</p>}
      </button>
      <button onClick={onClose} className="h-6 w-6 shrink-0 rounded text-faint hover:text-ink" aria-label="Dismiss">
        <X size={14} className="mx-auto" />
      </button>
    </div>
  )
}

/** Notifications in the bottom-right corner: audits that finish or wait for a reviewer. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const close = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), [])
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = next++
    setToasts((ts) => [...ts.slice(-3), { ...t, id }])
  }, [])

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 pb-[env(safe-area-inset-bottom)]"
      >
        {toasts.map((t) => (
          <Item key={t.id} t={t} close={close} />
        ))}
      </div>
    </Ctx.Provider>
  )
}
