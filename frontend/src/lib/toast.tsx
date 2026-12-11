import { CheckCircle2, CircleAlert, Info, X, XCircle } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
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

let next = 1

/** Notifications in the bottom-right corner: audits that finish or wait for a reviewer. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const navigate = useNavigate()
  const close = (id: number) => setToasts((ts) => ts.filter((t) => t.id !== id))
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = next++
    setToasts((ts) => [...ts.slice(-3), { ...t, id }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 6500)
  }, [])

  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((t) => {
          const Icon = ICON[t.tone]
          return (
            <div key={t.id} className="settle pointer-events-auto flex gap-3 rounded-panel border border-hairline bg-surface p-3.5 shadow-lift">
              <Icon size={18} className={`mt-px shrink-0 ${COLOR[t.tone]}`} />
              <button
                className="min-w-0 flex-1 text-left"
                onClick={() => {
                  if (t.to) navigate(t.to)
                  close(t.id)
                }}
              >
                <p className="text-[13.5px] font-medium">{t.title}</p>
                {t.body && <p className="mt-0.5 text-[12.5px] leading-snug text-muted">{t.body}</p>}
                {t.to && <p className="mt-1 text-[12.5px] font-medium text-accent-ink">Open</p>}
              </button>
              <button onClick={() => close(t.id)} className="h-6 w-6 shrink-0 rounded text-faint hover:text-ink" aria-label="Dismiss">
                <X size={14} className="mx-auto" />
              </button>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}
