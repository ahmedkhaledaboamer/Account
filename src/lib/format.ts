/**
 * Locale-aware formatting for the bilingual (Arabic/English, UAE) UI.
 *
 * Arabic goes through Intl with `ar-AE` and Latin digits (123), as UAE documents
 * use, expressed as a Unicode extension on the locale (`-u-nu-latn`). The helpers
 * still accept 'arab' (Arabic-Indic digits ١٢٣), but the app no longer offers it.
 * English uses `en-AE`.
 */
import type { PluralForms } from './i18n-text'

export type DigitStyle = 'arab' | 'latn'

/** Formatting locale: Arabic with Arabic-Indic or Latin digits, or English. */
export type FormatStyle = DigitStyle | 'en'

export const BASE_LOCALE = 'ar-AE'
export const ENGLISH_LOCALE = 'en-AE'

export function localeFor(style: FormatStyle): string {
  if (style === 'en') return ENGLISH_LOCALE
  return style === 'latn' ? `${BASE_LOCALE}-u-nu-latn` : `${BASE_LOCALE}-u-nu-arab`
}

// Intl constructors are relatively expensive; cache by (locale + options).
const numberFormatCache = new Map<string, Intl.NumberFormat>()

export function getNumberFormat(
  digits: FormatStyle,
  options: Intl.NumberFormatOptions = {},
): Intl.NumberFormat {
  const locale = localeFor(digits)
  const key = `${locale}|${JSON.stringify(options)}`
  let fmt = numberFormatCache.get(key)
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale, options)
    numberFormatCache.set(key, fmt)
  }
  return fmt
}

const dateFormatCache = new Map<string, Intl.DateTimeFormat>()

export function getDateFormat(
  digits: FormatStyle,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const locale = localeFor(digits)
  const key = `${locale}|${JSON.stringify(options)}`
  let fmt = dateFormatCache.get(key)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(locale, options)
    dateFormatCache.set(key, fmt)
  }
  return fmt
}

export function formatNumber(
  value: number,
  digits: FormatStyle,
  options: Intl.NumberFormatOptions = {},
): string {
  return getNumberFormat(digits, options).format(value)
}

/** Format an integer count (e.g. "١٢ قضية"). */
export function formatInteger(value: number, digits: FormatStyle): string {
  return formatNumber(value, digits, { maximumFractionDigits: 0 })
}

/**
 * "فاتورة واحدة" / "فاتورتان" / "٣ فواتير" / "١١ فاتورة" in Arabic,
 * "1 invoice" / "3 invoices" in English.
 */
export function countNoun(count: number, forms: PluralForms, style: FormatStyle): string {
  if (style === 'en')
    return `${formatInteger(count, style)} ${count === 1 ? forms.en.one : forms.en.other}`
  const ar = forms.ar
  if (count === 1) return ar.one
  if (count === 2) return ar.two
  const mod100 = Math.abs(count) % 100
  const noun = mod100 >= 3 && mod100 <= 10 ? ar.few : ar.many
  return `${formatInteger(count, style)} ${noun}`
}

/**
 * Format a percentage given in whole percent units (14 → "١٤٪").
 * Use basis points → percent conversion at the call site when needed.
 */
export function formatPercent(percent: number, digits: FormatStyle, fractionDigits = 0): string {
  return formatNumber(percent / 100, digits, {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  })
}

/** Replace digits in an arbitrary string (e.g. document numbers like INV-2026-0001). */
export function localizeDigits(input: string, digits: FormatStyle): string {
  if (digits !== 'arab') return toLatinDigits(input)
  return input.replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)))
}

// ---------------------------------------------------------------------------
// Input normalization
// ---------------------------------------------------------------------------

const ARABIC_INDIC_ZERO = 0x0660 // ٠
const EXTENDED_ARABIC_INDIC_ZERO = 0x06f0 // ۰ (Persian/Urdu)

/**
 * Convert any Arabic-Indic / Persian digits and Arabic separators to ASCII so
 * user input like "١٬٢٣٤٫٥٠" can be parsed.
 */
/* eslint-disable local/no-raw-arabic -- Arabic characters are data here, not UI text */
export function toLatinDigits(input: string): string {
  let out = ''
  for (const ch of input) {
    const code = ch.charCodeAt(0)
    if (code >= ARABIC_INDIC_ZERO && code <= ARABIC_INDIC_ZERO + 9) {
      out += String(code - ARABIC_INDIC_ZERO)
    } else if (code >= EXTENDED_ARABIC_INDIC_ZERO && code <= EXTENDED_ARABIC_INDIC_ZERO + 9) {
      out += String(code - EXTENDED_ARABIC_INDIC_ZERO)
    } else if (ch === '٫') {
      out += '.' // Arabic decimal separator
    } else if (ch === '٬' || ch === '،') {
      out += ',' // Arabic thousands separator / Arabic comma
    } else {
      out += ch
    }
  }
  return out
}

/**
 * Normalize Arabic text for search/matching:
 * - digits → Latin, lower-case Latin letters
 * - strip diacritics (tashkeel) and tatweel
 * - unify alef forms (أ إ آ ٱ → ا), taa marbuta (ة → ه), alef maqsura (ى → ي),
 *   hamza carriers (ؤ → و, ئ → ي)
 * - collapse whitespace
 */
export function normalizeArabic(input: string): string {
  return toLatinDigits(input)
    .toLowerCase()
    .replace(/[ً-ٰٟۖ-ۭ]/g, '') // tashkeel & Quranic marks
    .replace(/ـ/g, '') // tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
}
/* eslint-enable local/no-raw-arabic */

/** Case/diacritic-insensitive "contains" for Arabic + Latin text. */
export function matchesSearch(haystack: unknown, needle: string): boolean {
  const q = normalizeArabic(needle)
  if (!q) return true
  if (haystack === null || haystack === undefined) return false
  return normalizeArabic(String(haystack)).includes(q)
}

/** Arabic-aware filter for cmdk lists (matches value + keywords). Returns 1 (match) or 0. */
export function commandFilter(value: string, search: string, keywords?: string[]): number {
  const haystack = normalizeArabic([value, ...(keywords ?? [])].join(' '))
  return haystack.includes(normalizeArabic(search)) ? 1 : 0
}
