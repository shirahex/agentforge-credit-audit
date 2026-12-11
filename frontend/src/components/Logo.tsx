/** The mark: an A whose crossbar is the dashed refusal threshold. Its right leg drops
 *  under the line and turns back up, the way back to approval; the dot makes it read "Ai". */
const LEG = 'M6 42 L21 6.5 L31 34 C32.2 38.6 33.8 40.8 36.1 40.8 C38.3 40.8 39.8 39 39.8 36.2'

export function Logo({ size = 24, inverted = false, tile = false }: { size?: number; inverted?: boolean; tile?: boolean }) {
  const color = tile ? '#ffffff' : inverted ? '#a594ff' : 'var(--color-accent)'
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      {tile && <rect width="48" height="48" rx="11" fill="var(--color-accent)" />}
      <g transform={tile ? 'translate(6.5 6.5) scale(0.73)' : undefined}>
        <path d={LEG} fill="none" stroke={color} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="15.9" y1="29" x2="25.1" y2="29" stroke={color} strokeWidth="3.2" strokeDasharray="2.4 1" />
        <circle cx="39.8" cy="29.2" r="2.9" fill={color} />
      </g>
    </svg>
  )
}

/** Mark and wordmark, the one way the name is written. */
export function Brand({ inverted = false, size = 28, sub }: { inverted?: boolean; size?: number; sub?: string }) {
  return (
    <span className="flex items-center gap-2">
      <Logo size={size} inverted={inverted} />
      <span className="leading-none">
        <span className={`block text-[18px] font-[780] tracking-[-0.04em] ${inverted ? 'text-white' : 'text-ink'}`}>AgentForge</span>
        {sub && <span className={`mt-1 block text-[11.5px] font-medium tracking-[-0.005em] ${inverted ? 'text-white/50' : 'text-faint'}`}>{sub}</span>}
      </span>
    </span>
  )
}
