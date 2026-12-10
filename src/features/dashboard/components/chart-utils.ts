import { parseISODate } from '@/lib/dates'
import { getDateFormat } from '@/lib/format'
import type { Formatters } from '@/lib/use-format'
import type { ISODate } from '@/types'

/** Month name for axis labels ("Nov" / "نوفمبر"). */
export function monthLabel(iso: ISODate, f: Formatters, month: 'short' | 'long' = 'short') {
  return getDateFormat(f.digits, { month }).format(parseISODate(iso))
}

/** Compact y-axis tick: 0 / 5K / 20K. */
export function compactTick(f: Formatters, value: number) {
  return f.number(value, { notation: 'compact', maximumFractionDigits: 1 })
}
