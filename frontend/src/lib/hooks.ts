import { useCallback, useEffect, useRef, useState } from 'react'
import { getHealth, getQuota, listAudits } from './api'
import type { AuditSummary, Health } from '../types'

/** Light or dark: the saved choice, else the system setting (followed live until the user picks one). */
export function useTheme(): [string, () => void] {
  const [theme, setTheme] = useState<string>(() => document.documentElement.dataset.theme ?? 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem('af-theme')
    } catch {
      /* storage unavailable */
    }
    if (saved) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setTheme(mq.matches ? 'dark' : 'light')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  const toggle = useCallback(
    () =>
      setTheme((t) => {
        const next = t === 'dark' ? 'light' : 'dark'
        try {
          localStorage.setItem('af-theme', next)
        } catch {
          /* the choice lasts for this visit */
        }
        return next
      }),
    [],
  )
  return [theme, toggle]
}

/** Sets the browser tab title while the page is shown. */
export function useTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return
    const before = document.title
    document.title = `${title} · AgentForge`
    return () => {
      document.title = before
    }
  }, [title])
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Keeps the keyboard inside an open dialog and gives focus back to where it was when it closes. */
export function useDialogFocus<T extends HTMLElement>(open: boolean): React.RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    const box = ref.current
    if (box && !box.contains(document.activeElement)) {
      const first = box.matches('[data-autofocus]') ? box : (box.querySelector<HTMLElement>('[data-autofocus]') ?? box.querySelector<HTMLElement>(FOCUSABLE))
      ;(first ?? box).focus()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (before && document.contains(before)) before.focus({ preventScroll: true })
    }
  }, [open])
  return ref
}

/** Audits one visitor may still start this hour on the public demo (null: no limit). */
export function useQuota(): [{ limit: number; remaining: number } | null, () => void] {
  const [quota, setQuota] = useState<{ limit: number; remaining: number } | null>(null)
  const refresh = useCallback(() => {
    getQuota()
      .then((q) => setQuota(q.limit > 0 ? q : null))
      .catch(() => {})
  }, [])
  useEffect(refresh, [refresh])
  return [quota, refresh]
}

/** API health, polled; `down` turns true after a failed call and back as soon as one answers. */
export function useHealth(): { health: Health | null; down: boolean } {
  const [health, setHealth] = useState<Health | null>(null)
  const [down, setDown] = useState(false)
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const load = () =>
      getHealth()
        .then((h) => {
          if (!alive) return
          setHealth(h)
          setDown(false)
          timer = setTimeout(load, 15000)
        })
        .catch(() => {
          if (!alive) return
          setDown(true)
          timer = setTimeout(load, 4000)
        })
    load()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])
  return { health, down }
}

/** Audit list, refreshed while any audit is still running. */
export function useAudits(): { audits: AuditSummary[] | null; error: boolean } {
  const [audits, setAudits] = useState<AuditSummary[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setTimeout>
    const load = () =>
      listAudits()
        .then((a) => {
          if (!alive) return
          setAudits(a)
          setError(false)
          timer = setTimeout(load, a.some((x) => !x.done) ? 2500 : 12000)
        })
        .catch(() => {
          if (!alive) return
          setError(true)
          timer = setTimeout(load, 8000)
        })
    load()
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])
  return { audits, error }
}

/** Adds the class "in" to elements with the class "reveal" when they scroll into view. */
export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.in)')
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }),
      { rootMargin: '0px 0px -12% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/** Progress (0 to 1) of an element scrolling through the viewport. */
export function useScrollProgress<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight
      setProgress(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : r.top < 0 ? 1 : 0)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])
  return [ref, progress]
}

/** Window scroll position, throttled to animation frames (for parallax). */
export function useScrollY(): number {
  const [y, setY] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const onScroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          setY(window.scrollY)
        })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])
  return y
}

/** Animates a number from 0 to `target` once `active` turns true. */
export function useCountUp(target: number, active: boolean, ms = 1100): number {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!active) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setV(target)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms)
      setV(target * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, active, ms])
  return v
}

const VISITED = 'af-visited'

/** Console pages opened in this browser, for the walkthrough on the dashboard. */
export function visitedPaths(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(VISITED) ?? '[]') as string[])
  } catch {
    return new Set()
  }
}

export function recordVisit(path: string) {
  try {
    const seen = [...visitedPaths()].filter((p) => p !== path)
    localStorage.setItem(VISITED, JSON.stringify([...seen, path].slice(-200)))
  } catch {
    /* storage unavailable */
  }
}
