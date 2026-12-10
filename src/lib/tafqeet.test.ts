import { describe, expect, it } from 'vitest'
import { fils } from './money'
import { amountInWordsAr, numberToWordsAr } from './tafqeet'

describe('numberToWordsAr', () => {
  it.each([
    [0, 'صفر'],
    [7, 'سبعة'],
    [11, 'أحد عشر'],
    [21, 'واحد وعشرون'],
    [100, 'مائة'],
    [250, 'مائتان وخمسون'],
    [1_000, 'ألف'],
    [2_000, 'ألفان'],
    [3_500, 'ثلاثة آلاف وخمسمائة'],
    [15_750, 'خمسة عشر ألف وسبعمائة وخمسون'],
    [21_000, 'واحد وعشرون ألف'],
    [155_000, 'مائة وخمسة وخمسون ألف'],
    [1_250_000, 'مليون ومائتان وخمسون ألف'],
  ])('%i → %s', (n, words) => expect(numberToWordsAr(n)).toBe(words))
})

describe('amountInWordsAr', () => {
  it('writes dirhams and fils', () => {
    expect(amountInWordsAr(fils(1_050_000))).toBe('فقط عشرة آلاف وخمسمائة درهم إماراتي لا غير')
    expect(amountInWordsAr(fils(89_250))).toBe(
      'فقط ثمانمائة واثنان وتسعون درهم إماراتي وخمسون فلسًا لا غير',
    )
    expect(amountInWordsAr(fils(100))).toBe('فقط درهم واحد إماراتي لا غير')
    expect(amountInWordsAr(fils(500))).toBe('فقط خمسة دراهم إماراتي لا غير')
  })
})
