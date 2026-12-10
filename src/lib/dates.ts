/**
 * Date helpers. Business dates are ISO strings `yyyy-MM-dd` (see ISODate) and
 * are interpreted in LOCAL time to avoid the classic UTC off-by-one.
 * date-fns handles arithmetic; Intl handles Arabic display.
 */
import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isValid,
  parse,
  startOfMonth,
  startOfYear,
  endOfYear,
} from 'date-fns'
import type { ISODate } from '@/types'
import { type FormatStyle, getDateFormat } from './format'

const ISO_PATTERN = 'yyyy-MM-dd'
const ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string' || !ISO_REGEX.test(value)) return false
  return isValid(parse(value, ISO_PATTERN, new Date()))
}

/** Parse `yyyy-MM-dd` as a local-midnight Date. Throws on invalid input. */
export function parseISODate(value: ISODate): Date {
  const d = parse(value, ISO_PATTERN, new Date())
  if (!ISO_REGEX.test(value) || !isValid(d)) throw new RangeError(`Invalid ISO date: ${value}`)
  return d
}

export function toISODate(date: Date): ISODate {
  return format(date, ISO_PATTERN)
}

export function todayISO(now: Date = new Date()): ISODate {
  return toISODate(now)
}

export function nowISO(): string {
  return new Date().toISOString()
}

export function addDaysISO(value: ISODate, days: number): ISODate {
  return toISODate(addDays(parseISODate(value), days))
}

/** Calendar days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return differenceInCalendarDays(parseISODate(to), parseISODate(from))
}

export function isOverdue(dueDate: ISODate, today: ISODate = todayISO()): boolean {
  return daysBetween(dueDate, today) > 0
}

export function yearOf(value: ISODate): number {
  return Number(value.slice(0, 4))
}

export function startOfMonthISO(value: ISODate = todayISO()): ISODate {
  return toISODate(startOfMonth(parseISODate(value)))
}

export function endOfMonthISO(value: ISODate = todayISO()): ISODate {
  return toISODate(endOfMonth(parseISODate(value)))
}

export function startOfYearISO(value: ISODate = todayISO()): ISODate {
  return toISODate(startOfYear(parseISODate(value)))
}

export function endOfYearISO(value: ISODate = todayISO()): ISODate {
  return toISODate(endOfYear(parseISODate(value)))
}

export interface DateRange {
  from: ISODate
  to: ISODate
}

/**
 * Fiscal year containing `date`, for a fiscal year starting at `startMonth`
 * (1 = January; most UAE firms use the calendar year).
 */
export function fiscalYearRange(date: ISODate, startMonth = 1): DateRange {
  const d = parseISODate(date)
  const month = d.getMonth() + 1
  const startYear = month >= startMonth ? d.getFullYear() : d.getFullYear() - 1
  const start = new Date(startYear, startMonth - 1, 1)
  const end = addDays(new Date(startYear + 1, startMonth - 1, 1), -1)
  return { from: toISODate(start), to: toISODate(end) }
}

export function isWithinRange(value: ISODate, range: Partial<DateRange>): boolean {
  // ISO strings compare lexicographically in chronological order.
  if (range.from && value < range.from) return false
  if (range.to && value > range.to) return false
  return true
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

export type DateStyle = 'short' | 'medium' | 'long' | 'dayMonth'

const DATE_STYLES: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  short: { year: 'numeric', month: '2-digit', day: '2-digit' }, // ٠٩/١٢/٢٠٢٦
  medium: { year: 'numeric', month: 'short', day: 'numeric' }, // ٩ ديسمبر ٢٠٢٦
  long: { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' },
  /** No year: for lists where every date is in the current year. */
  dayMonth: { month: 'short', day: 'numeric' }, // ٩ ديسمبر
}

export function formatDate(
  value: ISODate | Date,
  digits: FormatStyle,
  style: DateStyle = 'medium',
): string {
  const d = typeof value === 'string' ? parseISODate(value) : value
  return getDateFormat(digits, DATE_STYLES[style]).format(d)
}

export function formatDateTime(value: string | Date, digits: FormatStyle): string {
  const d = typeof value === 'string' ? new Date(value) : value
  return getDateFormat(digits, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d)
}

export function formatMonthYear(value: ISODate | Date, digits: FormatStyle): string {
  const d = typeof value === 'string' ? parseISODate(value) : value
  return getDateFormat(digits, { year: 'numeric', month: 'long' }).format(d)
}

/**
 * Tax period containing `date`. UAE FTA quarterly periods are anchored on a
 * start month — for this firm 1 Mar–31 May, 1 Jun–31 Aug, 1 Sep–30 Nov, 1 Dec–28/29 Feb
 * → `vatPeriodFor(date, 3)`. `lengthMonths` = 1 for monthly filers.
 */
export function vatPeriodFor(date: ISODate, anchorMonth = 3, lengthMonths = 3): DateRange {
  const d = parseISODate(date)
  const monthIndex = d.getFullYear() * 12 + d.getMonth() // absolute month count
  const anchor = anchorMonth - 1
  const offset = (((monthIndex - anchor) % lengthMonths) + lengthMonths) % lengthMonths
  const startIndex = monthIndex - offset
  const start = new Date(Math.floor(startIndex / 12), startIndex % 12, 1)
  const end = addDays(
    new Date(Math.floor((startIndex + lengthMonths) / 12), (startIndex + lengthMonths) % 12, 1),
    -1,
  )
  return { from: toISODate(start), to: toISODate(end) }
}
