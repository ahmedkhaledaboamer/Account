import { describe, expect, it } from 'vitest'
import { amountInWords, amountInWordsEn, numberToWordsEn } from './amount-in-words'
import { fils } from './money'

describe('numberToWordsEn', () => {
  it.each([
    [0, 'Zero'],
    [7, 'Seven'],
    [15, 'Fifteen'],
    [21, 'Twenty-One'],
    [100, 'One Hundred'],
    [105, 'One Hundred and Five'],
    [999, 'Nine Hundred and Ninety-Nine'],
    [1_000, 'One Thousand'],
    [1_020, 'One Thousand and Twenty'],
    [10_500, 'Ten Thousand Five Hundred'],
    [892, 'Eight Hundred and Ninety-Two'],
    [1_000_001, 'One Million and One'],
    [2_345_678, 'Two Million Three Hundred and Forty-Five Thousand Six Hundred and Seventy-Eight'],
  ])('%i → %s', (n, words) => {
    expect(numberToWordsEn(n)).toBe(words)
  })

  it('rejects fractions and negatives', () => {
    expect(() => numberToWordsEn(1.5)).toThrow(RangeError)
    expect(() => numberToWordsEn(-1)).toThrow(RangeError)
  })
})

describe('amountInWordsEn', () => {
  it('writes dirhams and fils', () => {
    expect(amountInWordsEn(fils(1_050_000))).toBe('Ten Thousand Five Hundred UAE Dirhams Only')
    expect(amountInWordsEn(fils(102_050))).toBe(
      'One Thousand and Twenty UAE Dirhams and Fifty Fils Only',
    )
    expect(amountInWordsEn(fils(100))).toBe('One UAE Dirham Only')
    expect(amountInWordsEn(fils(1))).toBe('Zero UAE Dirhams and One Fils Only')
    expect(amountInWordsEn(fils(-250))).toBe('Minus Two UAE Dirhams and Fifty Fils Only')
  })
})

describe('amountInWords', () => {
  it('picks the language', () => {
    expect(amountInWords(fils(100), 'en')).toBe('One UAE Dirham Only')
    expect(amountInWords(fils(100), 'ar')).toBe('فقط درهم واحد إماراتي لا غير')
  })
})
