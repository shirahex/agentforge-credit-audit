import { Check, FileSearch, Gauge, Menu, Plus, RotateCcw, Route, Scale, ScrollText, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Rosette, WaveBand } from '../components/Guilloche'
import { Brand, Logo } from '../components/Logo'
import { Count } from '../components/ui'
import { useCountUp, useReveal } from '../lib/hooks'

const REPO = 'https://github.com/shirahex/agentforge-credit-audit'

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** True once the element has scrolled into view. */
function useInView<T extends HTMLElement>(threshold = 0.25): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) {
      setSeen(true)
      return
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen]
}

const LINKS = [
  ['#letter', 'Product'],
  ['#how', 'How it works'],
  ['#tour', 'Console'],
  ['#evidence', 'Evidence'],
  ['#compliance', 'Compliance'],
  ['#faq', 'FAQ'],
] as const

function Nav() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-300 ${
        solid || open ? 'border-b border-hairline bg-canvas/85 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-10 px-6 text-[14.5px]" aria-label="Main">
        <Link to="/" aria-label="AgentForge, home">
          <Brand />
        </Link>
        <div className="hidden items-center gap-7 text-soft lg:flex">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} className="transition-colors hover:text-ink">
              {label}
            </a>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <a href={REPO} target="_blank" rel="noreferrer" className="hidden h-10 items-center px-3 text-soft transition-colors hover:text-ink sm:inline-flex">
            GitHub
          </a>
          <Link
            to="/app"
            className="inline-flex h-10 items-center whitespace-nowrap rounded-control bg-ink px-4 font-medium text-canvas transition hover:bg-accent active:scale-[0.98]"
          >
            Open the console
          </Link>
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex h-10 w-10 items-center justify-center rounded-control text-ink lg:hidden"
            aria-label={open ? 'Close the menu' : 'Open the menu'}
            aria-expanded={open}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="settle border-t border-hairline px-6 pb-6 pt-2 lg:hidden">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} className="block border-b border-hairline py-3.5 text-[17px] text-ink">
              {label}
            </a>
          ))}
          <a href={REPO} target="_blank" rel="noreferrer" className="block py-3.5 text-[17px] text-ink">
            GitHub
          </a>
        </div>
      )}
    </header>
  )
}

/* ------------------------------------------------------------------ hero */

const ATTEMPTS = [
  { plan: 'Loan terms only', verdict: 'Rejected by the auditor', why: 'Every permitted change together reaches 33%, still above 26%.', ok: false },
  { plan: 'Terms and financial situation', verdict: 'Rejected by the auditor', why: 'The file it describes looks like no real past applicant.', ok: false },
  { plan: 'Wider ranges', verdict: 'Verified', why: 'Repay over 12 months, checking account at 200 DM, other plans settled.', ok: true },
]

/** The hero: a real audit (GC-0217) replayed step by step, as a printed decision document. */
function Replay() {
  const [phase, setPhase] = useState(reduced() ? 5 : 0)
  const [run, setRun] = useState(0)
  useEffect(() => {
    if (reduced()) return
    setPhase(0)
    const ids = [900, 2000, 3100, 4300, 5200].map((t, i) => setTimeout(() => setPhase(i + 1), t))
    return () => ids.forEach(clearTimeout)
  }, [run])
  const approved = phase >= 4

  return (
    <div className="relative mx-auto w-full max-w-[500px]" aria-label="Replay of the audit of applicant GC-0217" role="img">
      <div className="relative overflow-hidden rounded-[18px] bg-surface shadow-[0_40px_90px_-40px_rgb(23_20_42/0.45),0_0_0_1px_var(--color-hairline)]">
        <WaveBand className="h-9 w-full text-accent" lines={10} opacity={0.35} />
        <div className="px-7 pb-7 pt-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Logo size={26} tile />
              <div className="leading-tight">
                <p className="text-[13px] font-semibold">Credit decision audit</p>
                <p className="text-[12px] text-muted">3,104 DM over 18 months, business</p>
              </div>
            </div>
            <p className="serial whitespace-nowrap rounded-md bg-canvas px-2 py-1 text-[12px] text-soft ring-1 ring-inset ring-hairline">No. GC-0217</p>
          </div>

          <div className="mt-6">
            <div>
              <p className="text-[12.5px] text-muted">Risk of default</p>
              <p
                className={`num mt-1 text-[76px] font-[780] leading-[0.9] tracking-[-0.06em] transition-colors duration-700 ${
                  approved ? 'text-positive' : 'text-negative'
                }`}
              >
                <Count value={approved ? 22 : 57} format={(n) => `${Math.round(n)}%`} />
              </p>
            </div>
          </div>
          <div className="relative mt-4 h-2 rounded-full bg-canvas ring-1 ring-inset ring-hairline">
            <span className="absolute inset-y-0 left-0 rounded-l-full bg-positive/15" style={{ width: '26%' }} />
            <span className="absolute -top-1.5 h-5 w-[2px] rounded bg-ink" style={{ left: '26%' }} />
            <span
              className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface shadow transition-[left,background-color] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                approved ? 'bg-positive' : 'bg-negative'
              }`}
              style={{ left: `${approved ? 22 : 57}%` }}
            />
          </div>
          <p className="mt-2 text-[12px] text-muted" style={{ paddingLeft: 'calc(26% - 4px)' }}>
            refusal threshold, 26%
          </p>

          <ol className="mt-7 space-y-2.5">
            {ATTEMPTS.map((a, i) => {
              const visible = phase >= i + 1
              return (
                <li
                  key={a.plan}
                  className={`flex gap-3 rounded-xl px-3.5 py-3 transition-all duration-500 ${
                    visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                  } ${a.ok ? 'bg-positive/[0.07] ring-1 ring-inset ring-positive/20' : 'bg-canvas'}`}
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${a.ok ? 'bg-positive' : 'bg-negative/85'}`}
                  >
                    {a.ok ? <Check size={12} strokeWidth={3.2} /> : <X size={12} strokeWidth={3.2} />}
                  </span>
                  <div className="min-w-0 text-[13px] leading-snug">
                    <p>
                      <span className="font-semibold">Attempt {i + 1}, {a.plan.toLowerCase()}.</span>{' '}
                      <span className={a.ok ? 'text-positive' : 'text-negative'}>{a.verdict}.</span>
                    </p>
                    <p className="mt-0.5 text-muted">{a.why}</p>
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="mt-6 flex items-center justify-between border-t border-dashed border-hairline pt-4 text-[12.5px] text-muted">
            <span>{phase >= 5 ? 'Letter issued in French, report AF-20261115' : 'Five agents at work'}</span>
            <button
              onClick={() => setRun((r) => r + 1)}
              className={`flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-accent-ink transition hover:bg-accent-wash ${phase >= 5 ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            >
              <RotateCcw size={13} /> Replay
            </button>
          </div>
        </div>
        {phase >= 5 && (
          <div
            className="stamp absolute right-7 top-[118px] origin-top-right rounded-[10px] max-sm:right-4 max-sm:top-[104px] max-sm:scale-[0.72] border-[3px] border-positive px-3 py-1.5 text-positive"
            style={{ boxShadow: 'inset 0 0 0 2px var(--color-surface), inset 0 0 0 3.5px var(--color-positive)', background: 'color-mix(in srgb, var(--color-surface) 86%, transparent)' }}
          >
            <span className="block text-[19px] font-[800] uppercase leading-none tracking-[0.1em]">Path verified</span>
          </div>
        )}
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="relative overflow-hidden pb-24 pt-32 sm:pt-40">
      <div className="paper-screen pointer-events-none absolute inset-0 [mask-image:linear-gradient(180deg,black,transparent_85%)]" />
      <Rosette
        size={900}
        rings={20}
        petals={20}
        className="absolute -right-[300px] -top-[150px] h-[1040px] w-[1040px] [mask-image:radial-gradient(closest-side,black_55%,transparent)] max-lg:hidden"
        opacity={0.2}
      />
      <div className="relative mx-auto grid max-w-[1200px] items-center gap-16 px-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[13px] text-soft shadow-card ring-1 ring-hairline">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Open-source credit audit, built at FSBM Casablanca
          </p>
          <h1 className="display mt-7 text-[50px] sm:text-[66px] lg:text-[70px]">Every refused loan leaves with a reason and a way back.</h1>
          <p className="mt-7 max-w-[560px] text-[19px] leading-[1.55] text-soft">
            AgentForge puts five AI agents around a credit model. They explain the score, search for the smallest realistic change that turns a refusal into
            an approval, test it for bias and write the letter. When they are unsure, a person decides.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              to="/app/new"
              className="inline-flex h-12 items-center rounded-control bg-accent px-6 text-[15.5px] font-semibold text-white shadow-[0_14px_30px_-14px_var(--color-accent)] transition hover:bg-accent-ink active:scale-[0.98]"
            >
              Run a live audit
            </Link>
            <a
              href="#evidence"
              className="inline-flex h-12 items-center rounded-control bg-surface px-6 text-[15.5px] font-semibold text-ink shadow-card ring-1 ring-inset ring-hairline transition hover:bg-raised"
            >
              Read the evidence
            </a>
          </div>
          <p className="mt-10 max-w-[540px] border-l-2 border-accent pl-4 text-[14.5px] leading-relaxed text-muted">
            On 200 files the model never saw, <span className="font-semibold text-ink">78% of refusals</span> left with a verified way to approval, and{' '}
            <span className="font-semibold text-ink">all 22 decisions</span> that depended on sex or nationality reached a person.
          </p>
        </div>
        <Replay />
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ the letter */

function Note({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-bold text-white">{n}</span>
      <div>
        <p className="text-[15px] font-semibold">{title}</p>
        <p className="mt-0.5 text-[14px] leading-relaxed text-muted">{children}</p>
      </div>
    </div>
  )
}

function Mark({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <span className="rounded-[3px] bg-accent-wash box-decoration-clone px-0.5 text-ink">
      {children}
      <sup className="num ml-0.5 text-[10px] font-bold text-accent">{n}</sup>
    </span>
  )
}

function Letter() {
  return (
    <section id="letter" className="scroll-mt-20 border-y border-hairline bg-surface">
      <div className="mx-auto max-w-[1200px] px-6 py-28">
        <div className="reveal grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h2 className="display text-[40px] sm:text-[54px]">A refusal should be a starting point, not a dead end.</h2>
          <p className="text-[17px] leading-relaxed text-muted lg:pb-2">
            Credit models are accurate and opaque. The applicant gets one sentence. AgentForge turns the same decision into a letter that says why, what
            would change the answer, and who to ask for a second look.
          </p>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.25fr)_minmax(0,0.85fr)] lg:items-start">
          <figure className="reveal">
            <figcaption className="mb-3 text-[13.5px] font-medium text-muted">What applicants get today</figcaption>
            <div className="rounded-lg bg-canvas p-6 font-mono text-[12.5px] leading-relaxed text-muted ring-1 ring-inset ring-hairline">
              <p>Madame, Monsieur,</p>
              <p className="mt-3">Nous avons le regret de vous informer que votre demande de crédit n'a pas été retenue.</p>
              <p className="mt-3">Veuillez agréer nos salutations distinguées.</p>
            </div>
          </figure>

          <figure className="reveal">
            <figcaption className="mb-3 text-[13.5px] font-medium text-accent-ink">What AgentForge writes, applicant GC-0217</figcaption>
            <div className="relative overflow-hidden rounded-lg bg-surface shadow-lift ring-1 ring-hairline">
              <WaveBand className="h-6 w-full" lines={7} opacity={0.3} />
              <div className="px-7 pb-7 pt-3 text-[13.5px] leading-[1.7] text-soft">
                <div className="flex items-center justify-between text-[12px] text-muted">
                  <span className="flex items-center gap-2">
                    <Logo size={18} tile /> Service crédit
                  </span>
                  <span className="serial">Casablanca, réf. AF-20261115</span>
                </div>
                <p className="mt-5 font-semibold text-ink">Objet : votre demande de crédit de 3 104 DM sur 18 mois</p>
                <p className="mt-3">Madame, Monsieur,</p>
                <p className="mt-2">
                  Votre demande ne peut pas être acceptée en l'état : <Mark n={1}>le risque estimé est de 57 %, pour un seuil de 26 %. Il est surtout
                  lié à un compte courant à découvert et à d'autres crédits en cours.</Mark>
                </p>
                <p className="mt-2">
                  Piste vérifiée : <Mark n={2}>rembourser sur 12 mois au lieu de 18, ramener votre compte courant à 200 DM ou plus et solder vos autres
                  crédits. Le risque estimé passe alors à 22 %.</Mark>
                </p>
                <p className="mt-2">
                  <Mark n={3}>Vous pouvez demander le réexamen de votre dossier par un conseiller.</Mark>
                </p>
              </div>
            </div>
          </figure>

          <div className="reveal space-y-7 lg:pt-10">
            <Note n={1} title="The reason, in numbers">
              Taken from exact SHAP values. The wording is rejected if a factor is on the wrong side or a figure was not produced by a tool.
            </Note>
            <Note n={2} title="A way back that holds">
              Re-scored by the model, with margin, and checked against real past applicants. Age, sex and nationality are never asked to change.
            </Note>
            <Note n={3} title="A person, on request">
              The right to human review, as GDPR article 22 requires. Unsure cases go to a reviewer before any letter leaves.
            </Note>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ how it works */

const AGENTS = [
  {
    name: 'Analyste-Dossier',
    role: 'Checks the file',
    icon: FileSearch,
    text: 'Validates every field, flags inconsistencies, and finds the fifteen most similar past applicants and how many of them defaulted.',
    tool: 'validate_application, similar_cases, past_audits',
    out: '1 warning: overdrawn account, no guarantor. 6 of 15 similar applicants defaulted.',
  },
  {
    name: 'Modèle-Scoring',
    role: 'Scores and explains',
    icon: Gauge,
    text: 'A calibrated, monotone LightGBM gives the risk of default. Exact TreeSHAP values say which factors raised it, and the explanation is checked against them.',
    tool: 'score_applicant, explain',
    out: 'Risk 57%, threshold 26%: refused. Main factor: checking account.',
  },
  {
    name: 'Générateur-Contrefactuels',
    role: 'Searches for a way to approval',
    icon: Route,
    text: 'Plans which changes to try: loan terms first, then the financial situation, never age, sex or nationality. Exhaustive search and DiCE propose candidates.',
    tool: 'generate_counterfactuals, permitted_moves',
    out: 'Attempt 3: repay over 12 months, checking account at 200 DM or more.',
  },
  {
    name: 'Vérificateur-Équité',
    role: 'Audits every proposal',
    icon: Scale,
    text: 'Rejects anything unrealistic, unfair or fragile and runs the flip test. A rejection goes back to the generator with the reason, up to three times.',
    tool: 'plausibility, flip_test, group_fairness',
    out: 'Attempts 1 and 2 rejected with an objection. Attempt 3 kept.',
  },
  {
    name: 'Arbitre et Rédacteur',
    role: 'Closes or escalates',
    icon: ScrollText,
    text: 'Closes the case or hands it to a person: borderline score, failed flip test, no path, or a near-identical past file decided the other way. Writes the report and the letter.',
    tool: 'render_report, write_letter',
    out: 'Closed in 8.3 s. Report and letter issued.',
  },
]

function HowItWorks() {
  const [active, setActive] = useState(0)
  const [held, setHeld] = useState(false)
  const [ref, seen] = useInView<HTMLDivElement>(0.35)
  useEffect(() => {
    if (!seen || held || reduced()) return
    const id = setInterval(() => setActive((a) => (a + 1) % AGENTS.length), 4200)
    return () => clearInterval(id)
  }, [seen, held])
  const agent = AGENTS[active]
  const Icon = agent.icon
  return (
    <section id="how" className="scroll-mt-20">
      <div className="mx-auto max-w-[1200px] px-6 py-28">
        <div className="reveal max-w-[720px]">
          <h2 className="display text-[40px] sm:text-[54px]">Five agents pass one case file along. One of them can send it back.</h2>
          <p className="mt-5 text-[17px] leading-relaxed text-muted">
            Each agent has one job and its own tools, in a LangGraph state machine. Numbers always come from the tools. The language model plans and writes,
            and every answer it gives is checked before it is used.
          </p>
        </div>

        <div ref={ref} className="reveal mt-14">
          <div className="relative">
            <svg aria-hidden="true" className="absolute -top-9 left-0 hidden h-10 w-full md:block" viewBox="0 0 1000 40" preserveAspectRatio="none">
              <path d="M700 38 C 680 4, 520 4, 500 38" fill="none" stroke="var(--color-negative)" strokeWidth="1.6" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
              <path d="M494 30 L500 38 L508 31" fill="none" stroke="var(--color-negative)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
            </svg>
            <p className="absolute -top-14 left-1/2 hidden w-[20%] text-center text-[12.5px] font-medium text-negative md:block" style={{ left: '50%' }}>
              rejected, with a reason
            </p>
            <div role="tablist" aria-label="The five agents" className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
              {AGENTS.map((a, i) => {
                const A = a.icon
                const on = i === active
                return (
                  <button
                    key={a.name}
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      setActive(i)
                      setHeld(true)
                    }}
                    className={`group relative min-w-[200px] overflow-hidden rounded-panel p-4 text-left transition-all duration-300 md:min-w-0 ${
                      on ? 'bg-ink text-canvas shadow-lift' : 'bg-surface text-ink ring-1 ring-inset ring-hairline hover:ring-tint'
                    }`}
                  >
                    <span className="flex items-center justify-between">
                      <span className={`num text-[13px] font-semibold ${on ? 'text-tint' : 'text-faint'}`}>{i + 1}</span>
                      <A size={18} className={on ? 'text-[#b5a8ff]' : 'text-muted'} />
                    </span>
                    <span className="mt-6 block text-[15px] font-semibold leading-tight">{a.name}</span>
                    <span className={`mt-1 block text-[13px] ${on ? 'text-canvas/60' : 'text-muted'}`}>{a.role}</span>
                    {on && !held && seen && !reduced() && (
                      <span className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-accent" style={{ animation: 'grow-x 4.2s linear both' }} />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div key={agent.name} className="settle mt-4 grid overflow-hidden rounded-panel bg-surface ring-1 ring-hairline md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="p-7 sm:p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-wash text-accent-ink">
                <Icon size={20} />
              </span>
              <p className="mt-5 text-[22px] font-semibold tracking-[-0.02em]">{agent.name}</p>
              <p className="mt-3 text-[16px] leading-relaxed text-soft">{agent.text}</p>
            </div>
            <div className="paper-screen border-t border-hairline bg-canvas p-7 sm:p-8 md:border-l md:border-t-0">
              <p className="text-[13px] text-muted">Tools called</p>
              <p className="serial mt-1 text-[14px] text-ink">{agent.tool}</p>
              <p className="mt-6 text-[13px] text-muted">On applicant GC-0217</p>
              <p className="mt-1 text-[15px] font-medium leading-relaxed text-ink">{agent.out}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ console tour */

const TOUR = [
  { id: 'case', label: 'Case file', src: '/tour/case.webp', text: 'The verdict first: risk, threshold, the closing note and the stamp. Below, the reason with the SHAP waterfall, and the agents at work.' },
  { id: 'paths', label: 'Ways to approval', src: '/tour/paths.webp', text: 'Every verified path with its risk after the change, and a simulator to try other changes live against the model.' },
  { id: 'review', label: 'Human review', src: '/tour/review.webp', text: 'An escalated file waits with its reason and everything the agents tried. The reviewer decides and signs, then the report and the letter are issued again.' },
  { id: 'model', label: 'Model and fairness', src: '/tour/model.webp', text: 'Calibration, threshold choice and group fairness with confidence intervals, for the audited model and a model without protected attributes.' },
] as const

function Tour() {
  const [tab, setTab] = useState<(typeof TOUR)[number]['id']>('case')
  const row = useRef<HTMLDivElement>(null)
  const [ink, setInk] = useState({ x: 0, w: 0 })
  useEffect(() => {
    const place = () => {
      const el = row.current?.querySelector<HTMLElement>('[aria-selected="true"]')
      if (el) setInk({ x: el.offsetLeft, w: el.offsetWidth })
    }
    place()
    document.fonts?.ready.then(place)
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [tab])
  const current = TOUR.find((t) => t.id === tab)!
  return (
    <section id="tour" className="scroll-mt-20 border-y border-hairline bg-surface">
      <div className="mx-auto max-w-[1200px] px-6 py-28">
        <div className="reveal grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <h2 className="display text-[40px] sm:text-[54px]">A console for the people who sign off.</h2>
          <p className="text-[17px] leading-relaxed text-muted lg:pb-2">
            Credit officers, risk teams and compliance read the same case file. Everything an agent did is on the page, with the tool it called and what it
            returned.
          </p>
        </div>
        <div className="reveal mt-12">
          <div ref={row} role="tablist" aria-label="Console pages" className="no-scrollbar relative flex gap-1 overflow-x-auto border-b border-hairline">
            <span aria-hidden="true" className="tab-ink absolute bottom-0 left-0 h-[2px] bg-accent" style={{ width: ink.w, transform: `translateX(${ink.x}px)` }} />
            {TOUR.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={t.id === tab}
                onClick={() => setTab(t.id)}
                className={`h-12 shrink-0 px-4 text-[15px] transition-colors ${t.id === tab ? 'font-semibold text-ink' : 'text-muted hover:text-ink'}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p key={current.id + '-t'} className="fade-in mt-5 max-w-[720px] text-[15.5px] leading-relaxed text-soft">
            {current.text}
          </p>
          <div className="mt-7 overflow-hidden rounded-[14px] bg-canvas shadow-[0_50px_100px_-50px_rgb(23_20_42/0.5)] ring-1 ring-hairline">
            <div className="flex h-9 items-center gap-1.5 border-b border-hairline bg-surface px-4">
              <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
              <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
              <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
              <span className="serial ml-4 truncate text-[12px] text-faint">agentforge / app / {current.id}</span>
            </div>
            <div className="relative aspect-[1440/900]">
              {TOUR.map((t) => (
                <img
                  key={t.id}
                  src={t.src}
                  alt={`AgentForge console, ${t.label.toLowerCase()}`}
                  loading="lazy"
                  decoding="async"
                  width={1440}
                  height={900}
                  className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${t.id === tab ? 'opacity-100' : 'opacity-0'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ evidence */

/* Figures published by eval/run_eval.py on the 200 held-out files (99 refusals). */
const SYSTEMS = [
  { name: 'AgentForge, five agents with the verification loop', sound: 78, unsound: 0, highlight: true },
  { name: 'Without the rejection loop', sound: 39, unsound: 0 },
  { name: 'Without the auditor agent', sound: 39, unsound: 22 },
  { name: 'Model and DiCE alone, no agents', sound: 35, unsound: 100 },
  { name: 'One prompt to a language model, no tools', sound: 0, unsound: 100 },
]

function Evidence() {
  const [ref, seen] = useInView<HTMLDivElement>(0.3)
  const headline = useCountUp(78, seen, 1300)
  return (
    <section id="evidence" className="relative scroll-mt-20 overflow-hidden bg-night text-white">
      <Rosette size={700} rings={20} petals={16} color="#8b76ff" opacity={0.18} animate={false} className="absolute -left-[260px] -top-[200px] h-[760px] w-[760px]" />
      <div ref={ref} className="relative mx-auto grid max-w-[1200px] gap-16 px-6 py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p className="num text-[132px] font-[800] leading-[0.85] tracking-[-0.07em] text-[#b5a8ff] sm:text-[168px]">{Math.round(headline)}%</p>
          <h2 className="mt-6 text-[30px] font-[720] leading-[1.12] tracking-[-0.03em] sm:text-[36px]">
            of refused applicants leave with a way to approval that holds up.
          </h2>
          <p className="mt-5 max-w-[460px] text-[16px] leading-relaxed text-white/60">
            Measured on the 99 refusals of a test set the model never saw. Sound means permitted, re-scored with margin and realistic. Remove one agent and
            the figure halves, or wrong advice reaches the applicant.
          </p>
          <Link to="/app/model" className="mt-8 inline-flex h-11 items-center rounded-control bg-white/10 px-5 text-[14.5px] font-semibold text-white ring-1 ring-inset ring-white/15 transition hover:bg-white/15">
            See the model and fairness page
          </Link>
        </div>
        <div className="rounded-[18px] bg-white/[0.04] p-6 ring-1 ring-inset ring-white/10 sm:p-8">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-white/60">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-5 rounded-sm bg-[#8b76ff]" /> Given a sound way to approval
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-5 rounded-sm bg-[#ff6b5e]" /> Given unsound advice
            </span>
          </div>
          <ul className="mt-7 space-y-6">
            {SYSTEMS.map((s, i) => (
              <li key={s.name}>
                <p className={`text-[14.5px] ${s.highlight ? 'font-semibold text-white' : 'text-white/70'}`}>{s.name}</p>
                {[
                  [s.sound, s.highlight ? '#8b76ff' : 'rgb(255 255 255 / 0.32)', 'text-white'],
                  [s.unsound, '#ff6b5e', 'text-[#ff8a80]'],
                ].map(([v, color, text], j) => (
                  <div key={j} className="mt-2 flex items-center gap-3">
                    <span className="relative block h-2.5 flex-1 overflow-hidden rounded-sm bg-white/[0.07]">
                      <span
                        className="absolute inset-y-0 left-0 rounded-sm transition-[width] duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ width: seen ? `${v}%` : '0%', background: String(color), transitionDelay: `${i * 110 + j * 160}ms` }}
                      />
                    </span>
                    <span className={`num w-12 text-right text-[13.5px] font-semibold ${text}`}>{v}%</span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-8 border-t border-white/10 pt-5 text-[13.5px] leading-relaxed text-white/55">
            Asked alone, the same language model matched the credit model on 8 files of 12, missed the risk by 17 points on average, and none of its 24
            suggestions were permitted.
          </p>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ fairness */

function Fairness() {
  const [ref, seen] = useInView<HTMLDivElement>(0.35)
  const groups = [
    { title: 'Sex', gapA: 9, gapB: 1, bars: [['Women', 44, 52], ['Men', 53, 53]] },
    { title: 'Age', gapA: 18, gapB: 11, bars: [['18 to 25', 36, 45], ['26 to 40', 54, 54], ['41 and over', 55, 56]] },
  ] as const
  return (
    <section id="fairness" className="scroll-mt-20">
      <div className="mx-auto grid max-w-[1200px] gap-16 px-6 py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
        <div className="reveal">
          <h2 className="display text-[40px] sm:text-[52px]">Bias is measured twice, never assumed away.</h2>
          <p className="mt-5 text-[17px] leading-relaxed text-muted">
            Every file gets a flip test: change only the sex, the age or the nationality and score again. If the decision moves, a person decides. All 22
            test files that depend on a protected attribute were caught.
          </p>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">
            Across groups, removing protected attributes closes the gap for sex but not for age: the model rebuilds age from employment and housing. That is
            why the per-file test stays on.
          </p>
        </div>
        <div ref={ref} className="reveal grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          {groups.map((g) => (
            <div key={g.title} className="rounded-panel bg-surface p-6 ring-1 ring-hairline">
              <p className="text-[15px] font-semibold">{g.title}</p>
              <p className="mt-0.5 text-[13px] text-muted">
                Gap {g.gapA} points, then {g.gapB} without protected attributes
              </p>
              <div className="mt-6 flex h-[200px] items-end justify-around gap-3 border-b border-hairline">
                {g.bars.map(([label, a, b], i) => (
                  <div key={label} className="flex flex-col items-center">
                    <div className="flex items-end gap-1.5">
                      {[
                        [a, 'bg-caution'],
                        [b, 'bg-accent'],
                      ].map(([v, c], j) => (
                        <div key={j} className="flex flex-col items-center gap-1">
                          <span className="num text-[12px] font-semibold text-soft">{v}</span>
                          <span
                            className={`block w-7 rounded-t-[4px] ${c} transition-[height] duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)]`}
                            style={{ height: seen ? `${Number(v) * 2.6}px` : '0px', transitionDelay: `${i * 120 + j * 80}ms` }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-around text-[12.5px] text-muted">
                {g.bars.map(([label]) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-5 text-[13px] text-muted sm:col-span-2">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-caution" /> Audited model, approval rate in %
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Model without protected attributes
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ compliance */

const RULES = [
  {
    rule: 'GDPR, article 22',
    asks: 'A person can ask not to be judged by an automated decision alone.',
    does: 'Borderline, unfair or unresolved files stop in a review inbox. The reviewer’s name and reason enter the report.',
  },
  {
    rule: 'EU AI Act, annex III, 5(b)',
    asks: 'Credit scoring is high risk: transparency, logging and human oversight.',
    does: 'Every agent step, tool call and rejection is kept in a JSONL trace and a PDF report. The graph can stop and resume.',
  },
  {
    rule: 'Regulation B, 12 CFR 1002.9',
    asks: 'A refused applicant receives the principal reasons for the decision.',
    does: 'The letter names the main factors from SHAP, the verified path and the risk it leads to.',
  },
]

function Compliance() {
  return (
    <section id="compliance" className="scroll-mt-20 border-t border-hairline bg-surface">
      <div className="mx-auto max-w-[1200px] px-6 py-28">
        <div className="reveal max-w-[720px]">
          <h2 className="display text-[40px] sm:text-[54px]">Built for the rules credit decisions live under.</h2>
          <p className="mt-5 text-[17px] leading-relaxed text-muted">Each requirement became a feature, not a disclaimer.</p>
        </div>
        <div className="reveal mt-12 divide-y divide-hairline border-y border-hairline">
          <div className="hidden grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.3fr)] gap-8 py-3 text-[13px] text-muted md:grid">
            <span>Rule</span>
            <span>What it asks</span>
            <span>What AgentForge does</span>
          </div>
          {RULES.map((r) => (
            <div key={r.rule} className="grid gap-2 py-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.3fr)] md:gap-8">
              <p className="text-[17px] font-semibold tracking-[-0.01em]">{r.rule}</p>
              <p className="text-[15px] leading-relaxed text-muted">{r.asks}</p>
              <p className="flex gap-3 text-[15px] leading-relaxed text-ink">
                <Check size={18} className="mt-0.5 shrink-0 text-accent" strokeWidth={2.6} />
                {r.does}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ faq, closing, footer */

const FAQ: [string, string][] = [
  [
    'Does the language model decide who gets a loan?',
    'No. The score comes from a calibrated LightGBM model and every figure comes from a tool. The language model plans the search and writes the words; its answers are checked against the tool outputs, retried once, and replaced by rules if they still fail.',
  ],
  [
    'What happens when the agents are unsure?',
    'The file goes to a person. Borderline scores, a decision that changes with a protected attribute, no verified way to approval, or a near-identical past file decided the other way all stop the audit and open a review.',
  ],
  [
    'Can a way to approval ask someone to change their age or nationality?',
    'Never. Protected and fixed attributes are locked. Amounts and durations can only go down, account standing can only improve, and every proposal is re-scored and checked for realism against real past applicants.',
  ],
  [
    'What data is it trained on?',
    'The public German Credit dataset (1,000 loan files). The model never saw the 200 test files used for the published figures. Amounts are in Deutsche Mark, as in the dataset.',
  ],
  [
    'Does it work without an API key?',
    'Yes. Set the language model provider to none and every agent runs on rules. The scores, paths and fairness checks are identical; only the wording changes.',
  ],
  [
    'Is it ready for real lending decisions?',
    'It is a research system built for a Master in AI. The method, the code and the evaluation are open for review; a lender would need to retrain and validate it on its own portfolio and under its own regulator before using it.',
  ],
]

function Faq() {
  return (
    <section id="faq" className="scroll-mt-20">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-6 py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="reveal">
          <h2 className="display text-[40px] sm:text-[52px]">Questions a jury, a bank or a regulator would ask.</h2>
          <p className="mt-5 text-[16px] leading-relaxed text-muted">
            The architecture, the evaluation and every agent are documented in the{' '}
            <a href={REPO} target="_blank" rel="noreferrer" className="font-medium text-accent-ink underline decoration-tint underline-offset-4 hover:decoration-accent">
              repository
            </a>
            .
          </p>
        </div>
        <div className="reveal divide-y divide-hairline border-y border-hairline">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex items-center justify-between gap-6 py-5 text-[17px] font-semibold tracking-[-0.01em]">
                {q}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface ring-1 ring-hairline transition group-open:bg-accent group-open:text-white group-open:ring-accent">
                  <Plus size={16} className="transition-transform duration-300 group-open:rotate-45" />
                </span>
              </summary>
              <p className="pb-6 pr-12 text-[15.5px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section className="px-6 pb-24">
      <div className="reveal relative mx-auto max-w-[1200px] overflow-hidden rounded-[24px] bg-accent text-white">
        <Rosette size={600} rings={18} petals={14} color="#ffffff" opacity={0.16} animate={false} className="absolute -right-[140px] top-1/2 h-[640px] w-[640px] -translate-y-1/2" />
        <div className="relative max-w-[640px] px-8 py-16 sm:px-14 sm:py-20">
          <h2 className="text-[38px] font-[780] leading-[1.02] tracking-[-0.04em] sm:text-[54px]">Pick a real applicant and watch the agents work.</h2>
          <p className="mt-5 text-[17px] leading-relaxed text-white/75">Six files from the held-out test set, one for each route an audit can take. A few seconds each.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/app/new" className="inline-flex h-12 items-center rounded-control bg-white px-6 text-[15.5px] font-semibold text-accent-ink transition hover:bg-white/90 active:scale-[0.98]">
              Run a live audit
            </Link>
            <Link to="/app" className="inline-flex h-12 items-center rounded-control px-6 text-[15.5px] font-semibold text-white ring-1 ring-inset ring-white/35 transition hover:bg-white/10">
              Open the console
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

const STACK = ['LightGBM', 'TreeSHAP', 'DiCE', 'Fairlearn', 'LangGraph', 'FastAPI', 'React', 'SQLite']

function Footer() {
  const cols: [string, [string, string][]][] = [
    [
      'Product',
      [
        ['/app', 'Console'],
        ['/app/new', 'New audit'],
        ['/app/review', 'Review inbox'],
        ['/app/model', 'Model and fairness'],
      ],
    ],
    [
      'Learn',
      [
        ['#how', 'How it works'],
        ['#evidence', 'Evidence'],
        ['#compliance', 'Compliance'],
        ['#faq', 'FAQ'],
      ],
    ],
    [
      'Project',
      [
        [REPO, 'Source code'],
        [`${REPO}/blob/main/docs/architecture.md`, 'Architecture'],
        [`${REPO}/blob/main/docs/result-analysis.md`, 'Result analysis'],
      ],
    ],
  ]
  return (
    <footer className="bg-night text-white">
      <WaveBand className="h-10 w-full" lines={12} color="#8b76ff" opacity={0.22} />
      <div className="mx-auto grid max-w-[1200px] gap-12 px-6 py-16 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <Brand inverted />
          <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-white/55">
            Agentic credit audit with verified counterfactual explanations. A project of the Master of Excellence in Artificial Intelligence, FSBM, Université
            Hassan II de Casablanca.
          </p>
          <p className="mt-6 text-[12.5px] text-white/40">Built on {STACK.join(', ')}.</p>
        </div>
        {cols.map(([title, links]) => (
          <div key={title}>
            <p className="text-[13px] font-semibold text-white/85">{title}</p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-white/55">
              {links.map(([to, label]) => (
                <li key={label}>
                  {to.startsWith('/') ? (
                    <Link to={to} className="transition-colors hover:text-white">
                      {label}
                    </Link>
                  ) : (
                    <a href={to} {...(to.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})} className="transition-colors hover:text-white">
                      {label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-6 text-[12.5px] text-white/40">
          <span>Marouane Daouki and Imane Alouani, 2026</span>
          <span>German Credit data, amounts in Deutsche Mark</span>
        </div>
      </div>
    </footer>
  )
}

export function Landing() {
  useReveal()
  useEffect(() => {
    const prev = document.documentElement.dataset.theme
    document.documentElement.dataset.theme = 'light'
    document.title = 'AgentForge, credit decisions with a reason and a way back'
    return () => {
      if (prev) document.documentElement.dataset.theme = prev
    }
  }, [])

  return (
    <div data-theme="light" className="bg-canvas text-ink">
      <a href="#letter" className="sr-only z-[70] rounded-control bg-ink px-3 py-2 text-canvas focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Nav />
      <main>
        <Hero />
        <Letter />
        <HowItWorks />
        <Tour />
        <Evidence />
        <Fairness />
        <Compliance />
        <Faq />
        <Closing />
      </main>
      <Footer />
    </div>
  )
}
