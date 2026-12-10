/**
 * Amounts in words for printed documents, in the document's language.
 * Arabic comes from tafqeet.ts; English follows UAE (British) usage:
 * "One Thousand and Twenty UAE Dirhams and Fifty Fils Only".
 */
import type { Lang } from './i18n-text'
import type { Fils } from './money'
import { amountInWordsAr } from './tafqeet'

const ONES = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
]
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
const SCALES = ['', 'Thousand', 'Million', 'Billion', 'Trillion']

function belowHundred(n: number): string {
  if (n < 20) return ONES[n] ?? ''
  const tens = TENS[Math.floor(n / 10)] ?? ''
  const unit = n % 10
  return unit ? `${tens}-${ONES[unit]}` : tens
}

function belowThousand(n: number): string {
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  if (!hundreds) return belowHundred(rest)
  return `${ONES[hundreds]} Hundred${rest ? ` and ${belowHundred(rest)}` : ''}`
}

/** Whole number → English words, British style ("One Thousand and Five"). */
export function numberToWordsEn(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(`Expected a non-negative integer, got ${n}`)
  if (n === 0) return ONES[0] ?? 'Zero'
  const chunks: number[] = []
  for (let rest = n; rest > 0; rest = Math.floor(rest / 1000)) chunks.push(rest % 1000)
  const parts: string[] = []
  for (let i = chunks.length - 1; i >= 0; i--) {
    const chunk = chunks[i] ?? 0
    if (!chunk) continue
    const words = belowThousand(chunk)
    // "One Thousand and Twenty": British "and" before a final chunk under 100.
    const joiner = i === 0 && chunk < 100 && parts.length ? 'and ' : ''
    parts.push(`${joiner}${words}${SCALES[i] ? ` ${SCALES[i]}` : ''}`)
  }
  return parts.join(' ')
}

/** Fils → "Ten Thousand Five Hundred UAE Dirhams and Fifty Fils Only". */
export function amountInWordsEn(amount: Fils): string {
  const negative = amount < 0
  const abs = Math.abs(amount)
  const dirhams = Math.floor(abs / 100)
  const fils = abs % 100
  const dirhamPart = `${numberToWordsEn(dirhams)} UAE ${dirhams === 1 ? 'Dirham' : 'Dirhams'}`
  const filsPart = fils ? ` and ${numberToWordsEn(fils)} Fils` : ''
  return `${negative ? 'Minus ' : ''}${dirhamPart}${filsPart} Only`
}

export function amountInWords(amount: Fils, lang: Lang): string {
  return lang === 'ar' ? amountInWordsAr(amount) : amountInWordsEn(amount)
}
