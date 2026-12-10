import { describe, expect, it } from 'vitest'
import {
  abs,
  add,
  allocate,
  applyTax,
  divRound,
  formatMoney,
  formatMoneyForInput,
  fromDirhams,
  multiplyRatio,
  negate,
  parseMoney,
  percentOf,
  percentToBasisPoints,
  fils,
  splitEvenly,
  subtract,
  sum,
  sumBy,
  toDirhams,
  type Fils,
} from './money'

const p = fils

describe('fils()', () => {
  it('accepts safe integers and normalizes -0', () => {
    expect(p(150)).toBe(150)
    expect(Object.is(p(-0), 0)).toBe(true)
  })
  it('rejects floats, NaN and unsafe integers', () => {
    expect(() => p(1.5)).toThrow(RangeError)
    expect(() => p(Number.NaN)).toThrow(RangeError)
    expect(() => p(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError)
  })
})

describe('fromDirhams / toDirhams', () => {
  it('converts without float artefacts', () => {
    expect(fromDirhams(0.1)).toBe(10)
    expect(fromDirhams(0.29)).toBe(29) // 0.29 * 100 = 28.999999999999996
    expect(fromDirhams(1234.56)).toBe(123456)
    expect(fromDirhams(-12.3)).toBe(-1230)
  })
  it('rounds half away from zero at the third decimal', () => {
    expect(fromDirhams(1.005)).toBe(101) // naive Math.round(1.005*100) gives 100
    expect(fromDirhams(-1.005)).toBe(-101)
    expect(fromDirhams(1.004)).toBe(100)
  })
  it('round-trips', () => {
    expect(toDirhams(p(123456))).toBe(1234.56)
  })
})

describe('arithmetic', () => {
  it('adds, subtracts, sums', () => {
    expect(add(p(10), p(20), p(30))).toBe(60)
    expect(subtract(p(10), p(25))).toBe(-15)
    expect(sum([p(1), p(2), p(3)])).toBe(6)
    expect(sum([])).toBe(0)
    expect(sumBy([{ a: p(5) }, { a: p(7) }], (x) => x.a)).toBe(12)
    expect(negate(p(5))).toBe(-5)
    expect(abs(p(-5))).toBe(5)
  })
  it('0.1 + 0.2 is exact in fils', () => {
    expect(add(fromDirhams(0.1), fromDirhams(0.2))).toBe(fromDirhams(0.3))
  })
})

describe('divRound', () => {
  it.each([
    [5, 2, 3],
    [-5, 2, -3],
    [4, 3, 1],
    [5, 3, 2],
    [-7, 2, -4],
    [7, -2, -4],
    [0, 5, 0],
  ])('divRound(%i, %i) = %i', (n, d, expected) => {
    expect(divRound(n, d)).toBe(expected)
  })
  it('throws on zero denominator', () => {
    expect(() => divRound(1, 0)).toThrow()
  })
})

describe('percentages & tax', () => {
  it('computes UAE 5% VAT in basis points', () => {
    expect(percentOf(p(100_000), 500)).toBe(5_000)
    // 333.33 AED * 5% = 16.6665 → 16.67
    expect(percentOf(p(33_333), 500)).toBe(1_667)
    // any other rate still works (configurable)
    expect(percentOf(p(33_333), 1400)).toBe(4_667)
  })
  it('applyTax returns a consistent breakdown', () => {
    const t = applyTax(p(33_333), 500)
    expect(t).toEqual({ net: 33_333, tax: 1_667, gross: 35_000 })
    expect(t.net + t.tax).toBe(t.gross)
  })
  it('zero rate means no tax', () => {
    expect(applyTax(p(5000), 0).tax).toBe(0)
  })
  it('converts percent to basis points', () => {
    expect(percentToBasisPoints(5)).toBe(500)
    expect(percentToBasisPoints(2.5)).toBe(250)
  })
  it('multiplyRatio rounds half away from zero', () => {
    expect(multiplyRatio(p(1), 1, 2)).toBe(1)
    expect(multiplyRatio(p(-1), 1, 2)).toBe(-1)
  })
})

describe('allocate / splitEvenly', () => {
  const total = (xs: Fils[]) => xs.reduce((a, b) => a + b, 0)

  it('splits so parts sum exactly to the total', () => {
    const parts = splitEvenly(p(100_000), 3)
    expect(parts).toEqual([33_334, 33_333, 33_333])
    expect(total(parts)).toBe(100_000)
  })
  it('respects weights', () => {
    expect(allocate(p(1000), [50, 30, 20])).toEqual([500, 300, 200])
    const parts = allocate(p(1001), [1, 1])
    expect(total(parts)).toBe(1001)
  })
  it('handles negatives and zero weights', () => {
    expect(allocate(p(-1000), [1, 1, 1])).toEqual([-334, -333, -333])
    expect(allocate(p(100), [0, 1])).toEqual([0, 100])
  })
  it('rejects invalid input', () => {
    expect(() => allocate(p(100), [0, 0])).toThrow()
    expect(() => allocate(p(100), [-1, 2])).toThrow()
    expect(() => splitEvenly(p(100), 0)).toThrow()
    expect(allocate(p(100), [])).toEqual([])
  })
})

describe('parseMoney', () => {
  it.each([
    ['1234.5', 123_450],
    ['1,234.50', 123_450],
    ['١٬٢٣٤٫٥', 123_450],
    ['١٢٣٤', 123_400],
    ['۱۲۳', 12_300], // Persian digits
    ['  250 د.إ ', 25_000],
    ['250 درهم', 25_000],
    ['Dhs 1,000', 100_000],
    ['AED 99.99', 9_999],
    ['.5', 50],
    ['5.', 500],
    ['-10.25', -1025],
    ['+7', 700],
    ['0', 0],
  ])('parseMoney(%j) = %i', (input, expected) => {
    expect(parseMoney(input)).toBe(expected)
  })

  it.each(['', '   ', '-', 'abc', '1.234', '1.2.3', '12a', '--5'])('rejects %j', (input) => {
    expect(parseMoney(input)).toBeNull()
  })
})

describe('formatting', () => {
  it('formats for inputs with Latin digits and no grouping', () => {
    expect(formatMoneyForInput(p(123_450))).toBe('1234.50')
    expect(formatMoneyForInput(p(100))).toBe('1')
    expect(formatMoneyForInput(p(-5))).toBe('-0.05')
  })
  it('formats AED with Arabic digits by default style', () => {
    const s = formatMoney(p(123_450), { digits: 'arab' })
    expect(s).toContain('١٬٢٣٤٫٥٠')
    expect(s).toMatch(/د\.إ/)
  })
  it('formats with Latin digits when requested', () => {
    const s = formatMoney(p(123_450), { digits: 'latn', currency: false })
    expect(s).toMatch(/1.234.50/) // separators are Arabic glyphs; digits Latin
    expect(s).not.toMatch(/[٠-٩]/)
  })
  it('compacts whole amounts when asked', () => {
    expect(formatMoney(p(5000), { digits: 'latn', currency: false, compactDecimals: true })).toBe(
      '50',
    )
  })
})
