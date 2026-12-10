import { describe, expect, it } from 'vitest'
import { DOC_PREFIXES, formatDocNumber, nextDocNumber, parseDocNumber } from './numbering'

describe('document numbering', () => {
  it('formats with year and zero padding', () => {
    expect(formatDocNumber({ prefix: DOC_PREFIXES.invoice, year: 2026, seq: 1 })).toBe(
      'INV-2026-0001',
    )
    expect(formatDocNumber({ prefix: 'RCV', year: 2026, seq: 12345 })).toBe('RCV-2026-12345')
    expect(formatDocNumber({ prefix: 'JE', year: 2026, seq: 7 }, 6)).toBe('JE-2026-000007')
  })

  it('validates parts', () => {
    expect(() => formatDocNumber({ prefix: 'INV', year: 2026, seq: 0 })).toThrow()
    expect(() => formatDocNumber({ prefix: 'inv', year: 2026, seq: 1 })).toThrow()
    expect(() => formatDocNumber({ prefix: 'INV', year: 26, seq: 1 })).toThrow()
  })

  it('parses numbers', () => {
    expect(parseDocNumber('INV-2026-0042')).toEqual({ prefix: 'INV', year: 2026, seq: 42 })
    expect(parseDocNumber('garbage')).toBeNull()
  })

  it('computes the next number per prefix and year, tolerating gaps', () => {
    const existing = ['INV-2026-0001', 'INV-2026-0003', 'INV-2025-0099', 'RCV-2026-0010', 'bad']
    expect(nextDocNumber(existing, 'INV', 2026)).toBe('INV-2026-0004')
    expect(nextDocNumber(existing, 'INV', 2027)).toBe('INV-2027-0001') // resets yearly
    expect(nextDocNumber([], 'QUO', 2026)).toBe('QUO-2026-0001')
  })
})
