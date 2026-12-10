/**
 * Money helpers. ALL amounts are stored and computed as integer fils
 * (فلس, 1 AED = 100 fils). Floats are only ever produced for display or
 * charts via `toDirhams`, never fed back into calculations.
 *
 * `Fils` is a branded number so a raw `number` (e.g. dirhams typed by a
 * user) cannot be passed where minor units are expected without going through
 * `fils()`, `fromDirhams()` or `parseMoney()`.
 */
import { type FormatStyle, getNumberFormat, toLatinDigits } from './format'

declare const FilsBrand: unique symbol
export type Fils = number & { readonly [FilsBrand]: true }

export const FILS_PER_DIRHAM = 100
export const CURRENCY = 'AED'
export const ZERO = 0 as Fils

/** Basis points: 1 bp = 0.01%. 5% VAT = 500 bp. Integer to keep math exact. */
export type BasisPoints = number

// ---------------------------------------------------------------------------
// Construction
// ---------------------------------------------------------------------------

/** Wrap an integer number of fils. Throws on non-integers / unsafe ints. */
export function fils(value: number): Fils {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Fils must be a safe integer, got ${value}`)
  }
  // Normalize -0 to 0 so equality checks and formatting behave.
  return (value === 0 ? 0 : value) as Fils
}

export function isFils(value: unknown): value is Fils {
  return typeof value === 'number' && Number.isSafeInteger(value)
}

/**
 * Convert a dirhams amount (possibly fractional) to fils, rounding half away
 * from zero at the 3rd decimal. Goes through the decimal string representation
 * to avoid binary float artefacts (1.005 * 100 = 100.49999…).
 */
export function fromDirhams(dirhams: number): Fils {
  if (!Number.isFinite(dirhams)) throw new RangeError(`Invalid dirhams amount: ${dirhams}`)
  const parsed = parseDecimal(String(dirhams), { maxFractionDigits: Infinity, round: true })
  if (parsed === null) return fils(Math.round(dirhams * FILS_PER_DIRHAM)) // exponent form
  return parsed
}

/** Dirhams as a float — for display/charts ONLY. */
export function toDirhams(amount: Fils): number {
  return amount / FILS_PER_DIRHAM
}

// ---------------------------------------------------------------------------
// Arithmetic (results are always integers)
// ---------------------------------------------------------------------------

export function add(...amounts: Fils[]): Fils {
  let total = 0
  for (const a of amounts) total += a
  return fils(total)
}

export function subtract(a: Fils, b: Fils): Fils {
  return fils(a - b)
}

export function sum(amounts: Iterable<Fils>): Fils {
  let total = 0
  for (const a of amounts) total += a
  return fils(total)
}

/** Sum a projected money field over a list, e.g. sumBy(lines, l => l.amount). */
export function sumBy<T>(items: Iterable<T>, pick: (item: T) => Fils): Fils {
  let total = 0
  for (const item of items) total += pick(item)
  return fils(total)
}

export function negate(a: Fils): Fils {
  return fils(-a)
}

export function abs(a: Fils): Fils {
  return fils(Math.abs(a))
}

export const isZero = (a: Fils): boolean => a === 0
export const isPositive = (a: Fils): boolean => a > 0
export const isNegative = (a: Fils): boolean => a < 0

export function compare(a: Fils, b: Fils): -1 | 0 | 1 {
  return a < b ? -1 : a > b ? 1 : 0
}

export function min(a: Fils, b: Fils): Fils {
  return a <= b ? a : b
}

export function max(a: Fils, b: Fils): Fils {
  return a >= b ? a : b
}

/**
 * Integer division rounding half away from zero, without floats.
 * divRound(5, 2) = 3, divRound(-5, 2) = -3.
 */
export function divRound(numerator: number, denominator: number): number {
  if (denominator === 0) throw new RangeError('Division by zero')
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new RangeError('divRound expects safe integers')
  }
  const sign = Math.sign(numerator) * Math.sign(denominator)
  const n = Math.abs(numerator)
  const d = Math.abs(denominator)
  const q = Math.floor(n / d)
  const r = n - q * d
  return sign * (2 * r >= d ? q + 1 : q)
}

/** amount × numerator / denominator, rounded half away from zero. */
export function multiplyRatio(amount: Fils, numerator: number, denominator: number): Fils {
  return fils(divRound(amount * numerator, denominator))
}

/** Percentage of an amount expressed in basis points (500 bp = 5%). */
export function percentOf(amount: Fils, rate: BasisPoints): Fils {
  return multiplyRatio(amount, rate, 10_000)
}

/** Convert a whole/decimal percent (e.g. 14 or 2.5) to basis points. */
export function percentToBasisPoints(percent: number): BasisPoints {
  return Math.round(percent * 100)
}

export function basisPointsToPercent(bp: BasisPoints): number {
  return bp / 100
}

export interface TaxBreakdown {
  net: Fils
  tax: Fils
  gross: Fils
}

/** Compute tax on a net amount (e.g. UAE VAT 5% on fees). */
export function applyTax(net: Fils, rate: BasisPoints): TaxBreakdown {
  const tax = percentOf(net, rate)
  return { net, tax, gross: add(net, tax) }
}

/**
 * Split an amount by integer/decimal weights so the parts sum EXACTLY to the
 * total (largest-remainder method). Used for installment schedules.
 * allocate(1000, [1, 1, 1]) → [334, 333, 333]
 */
export function allocate(total: Fils, weights: readonly number[]): Fils[] {
  if (weights.length === 0) return []
  if (weights.some((w) => w < 0 || !Number.isFinite(w))) {
    throw new RangeError('Weights must be finite and non-negative')
  }
  const weightSum = weights.reduce((acc, w) => acc + w, 0)
  if (weightSum === 0) throw new RangeError('At least one weight must be positive')

  const sign = total < 0 ? -1 : 1
  const absTotal = Math.abs(total)
  const raw = weights.map((w) => (absTotal * w) / weightSum)
  const parts = raw.map((r) => Math.floor(r))
  let remainder = absTotal - parts.reduce((acc, p) => acc + p, 0)

  // Hand leftover fils to the largest fractional remainders (stable order).
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (let k = 0; remainder > 0; k = (k + 1) % order.length) {
    const target = order[k]
    if (!target) break
    parts[target.i] = (parts[target.i] ?? 0) + 1
    remainder--
  }
  return parts.map((p) => fils(sign * p))
}

/** Split evenly into n installments that sum exactly to the total. */
export function splitEvenly(total: Fils, count: number): Fils[] {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('count must be >= 1')
  return allocate(
    total,
    Array.from({ length: count }, () => 1),
  )
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

interface ParseDecimalOptions {
  maxFractionDigits: number
  round: boolean
}

/** Parse a plain decimal string ("-1234.5") into fils using integer math. */
function parseDecimal(
  input: string,
  { maxFractionDigits, round }: ParseDecimalOptions,
): Fils | null {
  const match = /^(-)?(\d*)(?:\.(\d*))?$/.exec(input)
  if (!match) return null
  const [, minus, intPart = '', fracPart = ''] = match
  if (intPart === '' && fracPart === '') return null
  if (fracPart.length > maxFractionDigits) return null

  const whole = intPart === '' ? 0 : Number(intPart)
  const cents = Number((fracPart + '00').slice(0, 2))
  // Round half away from zero using the third decimal digit.
  const roundUp = round && fracPart.length > 2 && Number(fracPart[2]) >= 5 ? 1 : 0
  const value = whole * FILS_PER_DIRHAM + cents + roundUp
  if (!Number.isSafeInteger(value)) return null
  return fils(minus ? -value : value)
}

/**
 * Parse user-typed money (dirhams) into fils. Accepts Arabic or Latin digits,
 * Arabic/Latin separators, spaces, and currency markers.
 * Returns null for empty/invalid input or more than 2 decimals.
 *
 *   parseMoney("١٬٢٣٤٫٥")   → 123450
 *   parseMoney("1,234.50 د.إ") → 123450
 */
export function parseMoney(input: string): Fils | null {
  const cleaned = toLatinDigits(input)
    .replace(/د\.?\s?إ\.?|درهم(?:ا|ان|ين)?|AED|Dhs?\.?|DH/gi, '')
    .replace(/[\s,‏‎؜]/g, '') // spaces, thousands sep, bidi marks
    .replace(/^\+/, '')
  if (cleaned === '' || cleaned === '-') return null
  return parseDecimal(cleaned, { maxFractionDigits: 2, round: false })
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export interface FormatMoneyOptions {
  digits: FormatStyle
  /** Show the currency symbol (د.إ). Default true. */
  currency?: boolean
  /** Hide ".00" for whole amounts. Default false (accounting shows 2 decimals). */
  compactDecimals?: boolean
  signDisplay?: Intl.NumberFormatOptions['signDisplay']
  /** Accounting style wraps negatives in parentheses. */
  accounting?: boolean
}

export function formatMoney(amount: Fils, options: FormatMoneyOptions): string {
  const {
    digits,
    currency = true,
    compactDecimals = false,
    signDisplay,
    accounting = false,
  } = options
  const fractionDigits = compactDecimals && amount % FILS_PER_DIRHAM === 0 ? 0 : 2
  const fmt = getNumberFormat(digits, {
    ...(currency ? { style: 'currency', currency: CURRENCY, currencyDisplay: 'symbol' } : {}),
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    ...(signDisplay ? { signDisplay } : {}),
    ...(accounting && currency ? { currencySign: 'accounting' } : {}),
  })
  return fmt.format(toDirhams(amount))
}

/**
 * Raw editable representation (Latin digits, no grouping) for inputs:
 * 123450 → "1234.50", 100 → "1".
 */
export function formatMoneyForInput(amount: Fils): string {
  const sign = amount < 0 ? '-' : ''
  const absValue = Math.abs(amount)
  const whole = Math.floor(absValue / FILS_PER_DIRHAM)
  const cents = absValue % FILS_PER_DIRHAM
  return cents === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(cents).padStart(2, '0')}`
}
