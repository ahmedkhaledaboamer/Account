/** Axis helpers shared by the charts (pure). */

/**
 * "Nice" axis ticks from 0 to ≥ max, stepping 1/2/2.5/5 × 10ⁿ, about `count` steps.
 * `niceTicks(17_300)` → [0, 5000, 10000, 15000, 20000].
 */
export function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0]
  const raw = max / count
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const normalized = raw / magnitude
  const factor =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10
  const step = factor * magnitude
  const steps = Math.ceil(max / step - 1e-9)
  return Array.from({ length: steps + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6)
}

/**
 * Nice ticks covering every value and zero (so bars and areas keep a zero baseline),
 * including negative values: `niceScale([-300, 1200])` → [-500, 0, 500, 1000, 1500].
 */
export function niceScale(values: readonly number[], count = 4): number[] {
  const finite = values.filter(Number.isFinite)
  const lo = Math.min(0, ...finite)
  const hi = Math.max(0, ...finite)
  if (lo === 0) return niceTicks(hi, count)
  if (hi === 0)
    return niceTicks(-lo, count)
      .map((v) => (v === 0 ? 0 : -v))
      .reverse()
  const step = niceTicks(hi - lo, count)[1] ?? hi - lo
  const ticks: number[] = []
  for (let v = Math.floor(lo / step) * step; v < hi + step - 1e-9; v += step)
    ticks.push(Math.round(v * 1e6) / 1e6)
  return ticks
}

/** (current − previous) / |previous|, or null when there is no meaningful base. */
export function relativeChange(current: number, previous: number | undefined): number | null {
  if (previous === undefined || previous === 0) return null
  return (current - previous) / Math.abs(previous)
}
