import { useMemo } from 'react'

/** Polyline length, so each engraved line can be drawn in with a dash offset. */
function measure(points: [number, number][]) {
  let len = 0
  for (let i = 1; i < points.length; i++) len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  return Math.ceil(len)
}

function toPath(points: [number, number][]) {
  return 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
}

/**
 * A rosette of engraved rings, as printed on cheques and banknotes.
 * Each ring is a circle whose radius waves `petals` times; the phase shifts
 * from ring to ring, which gives the woven moiré of security printing.
 */
export function Rosette({
  size = 560,
  rings = 22,
  petals = 18,
  inner = 0.26,
  outer = 0.47,
  wave = 0.035,
  className = '',
  color = 'var(--color-accent)',
  opacity = 0.32,
  animate = true,
}: {
  size?: number
  rings?: number
  petals?: number
  inner?: number
  outer?: number
  wave?: number
  className?: string
  color?: string
  opacity?: number
  animate?: boolean
}) {
  const paths = useMemo(() => {
    const c = size / 2
    return Array.from({ length: rings }, (_, i) => {
      const k = i / (rings - 1)
      const base = (inner + (outer - inner) * k) * size
      const amp = wave * size * (0.55 + 0.45 * Math.sin(k * Math.PI))
      const phase = k * Math.PI * 1.6
      const pts: [number, number][] = []
      for (let s = 0; s <= 360; s++) {
        const t = (s / 360) * Math.PI * 2
        const r = base + amp * Math.sin(petals * t + phase) + amp * 0.35 * Math.sin(petals * 2 * t - phase)
        pts.push([c + r * Math.cos(t), c + r * Math.sin(t)])
      }
      return { d: toPath(pts), len: measure(pts) }
    })
  }, [size, rings, petals, inner, outer, wave])
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${size} ${size}`}
      className={`${animate ? 'guilloche' : ''} pointer-events-none ${className}`}
      fill="none"
      stroke={color}
      strokeOpacity={opacity}
      strokeWidth={0.9}
    >
      {paths.map((p, i) => (
        <path key={i} d={p.d} style={{ ['--len' as string]: p.len, ['--i' as string]: i }} />
      ))}
    </svg>
  )
}

/** A band of interlaced waves, like the border of a cheque. */
export function WaveBand({
  width = 1200,
  height = 64,
  lines = 9,
  color = 'var(--color-accent)',
  opacity = 0.28,
  className = '',
  animate = false,
}: {
  width?: number
  height?: number
  lines?: number
  color?: string
  opacity?: number
  className?: string
  animate?: boolean
}) {
  const paths = useMemo(() => {
    return Array.from({ length: lines }, (_, i) => {
      const k = i / Math.max(1, lines - 1)
      const pts: [number, number][] = []
      for (let x = 0; x <= width; x += 6) {
        const y = height / 2 + Math.sin(x / 38 + k * Math.PI) * height * 0.32 + Math.sin(x / 11 - k * 2.4) * height * 0.06
        pts.push([x, y])
      }
      return { d: toPath(pts), len: measure(pts) }
    })
  }, [width, height, lines])
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={`${animate ? 'guilloche' : ''} pointer-events-none ${className}`}
      fill="none"
      stroke={color}
      strokeOpacity={opacity}
      strokeWidth={0.8}
      vectorEffect="non-scaling-stroke"
    >
      {paths.map((p, i) => (
        <path key={i} d={p.d} style={{ ['--len' as string]: p.len, ['--i' as string]: i }} />
      ))}
    </svg>
  )
}
