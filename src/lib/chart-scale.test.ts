import { describe, expect, it } from 'vitest'
import { niceScale, niceTicks, relativeChange } from './chart-scale'

describe('niceTicks', () => {
  it('rounds the top of the axis up to a nice step', () => {
    expect(niceTicks(17_300)).toEqual([0, 5000, 10000, 15000, 20000])
    expect(niceTicks(100)).toEqual([0, 25, 50, 75, 100])
    expect(niceTicks(9)).toEqual([0, 2.5, 5, 7.5, 10])
    expect(niceTicks(1_234_567)).toEqual([0, 500000, 1000000, 1500000])
  })

  it('returns a lone zero tick for empty data', () => {
    expect(niceTicks(0)).toEqual([0])
    expect(niceTicks(Number.NaN)).toEqual([0])
  })
})

describe('niceScale', () => {
  it('keeps zero on the axis for positive data', () => {
    expect(niceScale([1200, 17_300])).toEqual([0, 5000, 10000, 15000, 20000])
  })

  it('covers negative values with the same step', () => {
    expect(niceScale([-300, 1200])).toEqual([-500, 0, 500, 1000, 1500])
    expect(niceScale([-90, -10])).toEqual([-100, -75, -50, -25, 0])
  })

  it('ignores non-finite values', () => {
    expect(niceScale([Number.NaN, 40])).toEqual([0, 10, 20, 30, 40])
  })
})

describe('relativeChange', () => {
  it('is relative to the size of the previous value', () => {
    expect(relativeChange(110, 100)).toBeCloseTo(0.1)
    expect(relativeChange(-50, -100)).toBeCloseTo(0.5) // less negative = up
  })

  it('has no base when there is nothing (or zero) to compare with', () => {
    expect(relativeChange(10, 0)).toBeNull()
    expect(relativeChange(10, undefined)).toBeNull()
  })
})
