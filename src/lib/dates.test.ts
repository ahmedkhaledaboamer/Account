import { describe, expect, it } from 'vitest'
import {
  addDaysISO,
  daysBetween,
  endOfMonthISO,
  fiscalYearRange,
  formatDate,
  isISODate,
  isOverdue,
  isWithinRange,
  parseISODate,
  startOfMonthISO,
  toISODate,
  vatPeriodFor,
} from './dates'

describe('ISO dates', () => {
  it('validates', () => {
    expect(isISODate('2026-02-28')).toBe(true)
    expect(isISODate('2026-02-30')).toBe(false)
    expect(isISODate('2026/02/01')).toBe(false)
    expect(isISODate(20260201)).toBe(false)
  })
  it('round-trips in local time (no UTC off-by-one)', () => {
    expect(toISODate(parseISODate('2026-01-01'))).toBe('2026-01-01')
  })
  it('does arithmetic', () => {
    expect(addDaysISO('2026-12-30', 3)).toBe('2027-01-02')
    expect(daysBetween('2026-01-01', '2026-01-31')).toBe(30)
    expect(startOfMonthISO('2026-02-15')).toBe('2026-02-01')
    expect(endOfMonthISO('2028-02-10')).toBe('2028-02-29')
  })
  it('detects overdue', () => {
    expect(isOverdue('2026-01-10', '2026-01-11')).toBe(true)
    expect(isOverdue('2026-01-10', '2026-01-10')).toBe(false)
  })
  it('checks ranges', () => {
    expect(isWithinRange('2026-05-01', { from: '2026-01-01', to: '2026-12-31' })).toBe(true)
    expect(isWithinRange('2025-12-31', { from: '2026-01-01' })).toBe(false)
    expect(isWithinRange('2026-05-01', {})).toBe(true)
  })
})

describe('fiscal year', () => {
  it('calendar fiscal year', () => {
    expect(fiscalYearRange('2026-06-15')).toEqual({ from: '2026-01-01', to: '2026-12-31' })
  })
  it('July–June fiscal year', () => {
    expect(fiscalYearRange('2026-06-15', 7)).toEqual({ from: '2025-07-01', to: '2026-06-30' })
    expect(fiscalYearRange('2026-07-01', 7)).toEqual({ from: '2026-07-01', to: '2027-06-30' })
  })
})

describe('display', () => {
  it('formats with Arabic or Latin digits', () => {
    expect(formatDate('2026-12-09', 'arab', 'short')).toMatch(/[٠-٩]/)
    expect(formatDate('2026-12-09', 'latn', 'short')).toMatch(/2026/)
    expect(formatDate('2026-12-09', 'latn', 'medium')).toContain('ديسمبر')
    expect(formatDate('2026-12-09', 'en', 'dayMonth')).toBe('9 Dec')
    expect(formatDate('2026-12-09', 'latn', 'dayMonth')).not.toMatch(/2026/)
  })
})

describe('VAT periods (UAE FTA quarters anchored on March)', () => {
  it.each([
    ['2026-09-01', '2026-09-01', '2026-11-30'],
    ['2026-11-30', '2026-09-01', '2026-11-30'],
    ['2026-12-09', '2026-12-01', '2027-02-28'],
    ['2028-02-15', '2027-12-01', '2028-02-29'], // leap year
    ['2026-03-01', '2026-03-01', '2026-05-31'],
    ['2026-08-31', '2026-06-01', '2026-08-31'],
  ])('%s → %s..%s', (date, from, to) => {
    expect(vatPeriodFor(date, 3)).toEqual({ from, to })
  })
  it('supports monthly periods', () => {
    expect(vatPeriodFor('2026-02-10', 1, 1)).toEqual({ from: '2026-02-01', to: '2026-02-28' })
  })
})
