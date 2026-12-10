/**
 * Arabic amount in words (تفقيط) for vouchers and invoices:
 *   amountInWordsAr(350050) → "فقط ثلاثة آلاف وخمسمائة درهم وخمسون فلسًا لا غير"
 * Uses the common commercial style (masculine counting, "درهم" after the number).
 */
import type { Fils } from './money'

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة']
const TEENS = [
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
]
const TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون']
const HUNDREDS = [
  '',
  'مائة',
  'مائتان',
  'ثلاثمائة',
  'أربعمائة',
  'خمسمائة',
  'ستمائة',
  'سبعمائة',
  'ثمانمائة',
  'تسعمائة',
]

function below1000(n: number): string {
  const h = Math.floor(n / 100)
  const rest = n % 100
  const parts: string[] = []
  if (h) parts.push(HUNDREDS[h] ?? '')
  if (rest) {
    if (rest < 10) parts.push(ONES[rest] ?? '')
    else if (rest < 20) parts.push(TEENS[rest - 10] ?? '')
    else {
      const o = rest % 10
      const t = TENS[Math.floor(rest / 10)] ?? ''
      parts.push(o ? `${ONES[o]} و${t}` : t)
    }
  }
  return parts.join(' و')
}

interface Scale {
  value: number
  one: string
  two: string
  plural: string
}

const SCALES: Scale[] = [
  { value: 1_000_000_000, one: 'مليار', two: 'ملياران', plural: 'مليارات' },
  { value: 1_000_000, one: 'مليون', two: 'مليونان', plural: 'ملايين' },
  { value: 1_000, one: 'ألف', two: 'ألفان', plural: 'آلاف' },
]

function scaled(count: number, s: Scale): string {
  if (count === 1) return s.one
  if (count === 2) return s.two
  if (count >= 3 && count <= 10) return `${below1000(count)} ${s.plural}`
  return `${below1000(count)} ${s.one}`
}

/** Integer to Arabic words (0 → "صفر"). */
export function numberToWordsAr(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError(`Unsupported number: ${n}`)
  if (n === 0) return 'صفر'
  const parts: string[] = []
  let rest = n
  for (const s of SCALES) {
    const count = Math.floor(rest / s.value)
    if (count) parts.push(scaled(count, s))
    rest %= s.value
  }
  if (rest) parts.push(below1000(rest))
  return parts.join(' و')
}

function currencyWord(
  n: number,
  forms: [one: string, two: string, few: string, many: string],
): string {
  const mod100 = n % 100
  if (n === 1) return forms[0]
  if (n === 2) return forms[1]
  if (mod100 >= 3 && mod100 <= 10) return forms[2]
  return forms[3]
}

export function amountInWordsAr(amount: Fils): string {
  const negative = amount < 0
  const abs = Math.abs(amount)
  const dirhams = Math.floor(abs / 100)
  const fils = abs % 100
  const dirhamPart =
    dirhams === 1
      ? 'درهم واحد'
      : dirhams === 2
        ? 'درهمان'
        : `${numberToWordsAr(dirhams)} ${currencyWord(dirhams, ['درهم', 'درهمان', 'دراهم', 'درهم'])}`
  const filsPart = fils
    ? ` و${fils === 1 ? 'فلس واحد' : fils === 2 ? 'فلسان' : `${numberToWordsAr(fils)} ${currencyWord(fils, ['فلس', 'فلسان', 'فلوس', 'فلسًا'])}`}`
    : ''
  return `${negative ? 'سالب ' : ''}فقط ${dirhamPart} إماراتي${filsPart} لا غير`
}
