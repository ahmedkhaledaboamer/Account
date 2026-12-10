/**
 * Sequential document numbering per type and year: INV-2026-0001.
 * The sequence resets every (fiscal) year. The repository layer is responsible
 * for reserving numbers atomically; these helpers are pure.
 */

export const DOC_PREFIXES = {
  quote: 'QUO',
  invoice: 'INV',
  receipt: 'RCV',
  payment: 'PAY',
  journal: 'JE',
  trust: 'TRS',
  case: 'CS',
} as const

export type DocKind = keyof typeof DOC_PREFIXES

export interface DocNumberParts {
  prefix: string
  year: number
  seq: number
}

export const DEFAULT_SEQUENCE_PADDING = 4

export function formatDocNumber(
  { prefix, year, seq }: DocNumberParts,
  padding: number = DEFAULT_SEQUENCE_PADDING,
): string {
  if (!Number.isInteger(seq) || seq < 1) throw new RangeError(`Invalid sequence: ${seq}`)
  if (!Number.isInteger(year) || year < 1900 || year > 9999)
    throw new RangeError(`Invalid year: ${year}`)
  if (!/^[A-Z][A-Z0-9]*$/.test(prefix)) throw new RangeError(`Invalid prefix: ${prefix}`)
  return `${prefix}-${year}-${String(seq).padStart(padding, '0')}`
}

const DOC_NUMBER_REGEX = /^([A-Z][A-Z0-9]*)-(\d{4})-(\d+)$/

export function parseDocNumber(value: string): DocNumberParts | null {
  const m = DOC_NUMBER_REGEX.exec(value.trim())
  if (!m) return null
  const [, prefix, year, seq] = m
  if (!prefix || !year || !seq) return null
  return { prefix, year: Number(year), seq: Number(seq) }
}

/**
 * Next number given existing ones. Ignores other prefixes/years and malformed
 * values; tolerates gaps (cancelled documents keep their number).
 */
export function nextDocNumber(
  existing: Iterable<string>,
  prefix: string,
  year: number,
  padding: number = DEFAULT_SEQUENCE_PADDING,
): string {
  let maxSeq = 0
  for (const value of existing) {
    const parts = parseDocNumber(value)
    if (parts && parts.prefix === prefix && parts.year === year && parts.seq > maxSeq) {
      maxSeq = parts.seq
    }
  }
  return formatDocNumber({ prefix, year, seq: maxSeq + 1 }, padding)
}
