import { describe, expect, it } from 'vitest'
import {
  formatInteger,
  formatPercent,
  localeFor,
  localizeDigits,
  matchesSearch,
  normalizeArabic,
  toLatinDigits,
  countNoun,
} from './format'
import { plural } from './i18n-text'

describe('locale', () => {
  it('builds numbering-system locales', () => {
    expect(localeFor('arab')).toBe('ar-AE-u-nu-arab')
    expect(localeFor('latn')).toBe('ar-AE-u-nu-latn')
  })
  it('formats integers in both digit styles', () => {
    expect(formatInteger(2026, 'arab')).toBe('٢٬٠٢٦')
    expect(formatInteger(2026, 'latn')).toMatch(/^2.026$/)
  })
  it('formats percent', () => {
    expect(formatPercent(14, 'arab')).toContain('١٤')
    expect(formatPercent(14, 'latn')).toContain('14')
  })
})

describe('digit conversion', () => {
  it('converts Arabic-Indic and Persian digits and separators', () => {
    expect(toLatinDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789')
    expect(toLatinDigits('۰۱۲۳')).toBe('0123')
    expect(toLatinDigits('١٬٢٣٤٫٥')).toBe('1,234.5')
  })
  it('localizes digits inside strings', () => {
    expect(localizeDigits('INV-2026-0001', 'arab')).toBe('INV-٢٠٢٦-٠٠٠١')
    expect(localizeDigits('INV-٢٠٢٦', 'latn')).toBe('INV-2026')
  })
})

describe('normalizeArabic / matchesSearch', () => {
  it('unifies letter variants and strips diacritics', () => {
    expect(normalizeArabic('أحمد')).toBe('احمد')
    expect(normalizeArabic('إسلام')).toBe('اسلام')
    expect(normalizeArabic('مُحَمَّد')).toBe('محمد')
    expect(normalizeArabic('قضيّة')).toBe('قضيه')
    expect(normalizeArabic('مصطفى')).toBe('مصطفي')
    expect(normalizeArabic('  شركة   النور  ')).toBe('شركه النور')
  })
  it('matches regardless of hamza / taa marbuta / digits', () => {
    expect(matchesSearch('أحمد عبد الله', 'احمد')).toBe(true)
    expect(matchesSearch('شركة النور', 'النور')).toBe(true)
    expect(matchesSearch('قضية رقم ١٢٣', '123')).toBe(true)
    expect(matchesSearch('ACME Corp', 'acme')).toBe(true)
    expect(matchesSearch('محمود', 'احمد')).toBe(false)
    expect(matchesSearch(null, 'x')).toBe(false)
    expect(matchesSearch('anything', '  ')).toBe(true)
  })
})

describe('countNoun', () => {
  const invoices = plural(
    { one: 'فاتورة واحدة', two: 'فاتورتان', few: 'فواتير', many: 'فاتورة' },
    { one: 'invoice', other: 'invoices' },
  )
  it('uses the Arabic counted-noun forms', () => {
    expect(countNoun(1, invoices, 'latn')).toBe('فاتورة واحدة')
    expect(countNoun(2, invoices, 'latn')).toBe('فاتورتان')
    expect(countNoun(3, invoices, 'latn')).toBe('3 فواتير')
    expect(countNoun(10, invoices, 'latn')).toBe('10 فواتير')
    expect(countNoun(11, invoices, 'latn')).toBe('11 فاتورة')
    expect(countNoun(103, invoices, 'latn')).toBe('103 فواتير')
    expect(countNoun(0, invoices, 'latn')).toBe('0 فاتورة')
  })
  it('localizes the number', () => {
    expect(countNoun(5, invoices, 'arab')).toBe('٥ فواتير')
  })
  it('uses English singular/plural in English', () => {
    expect(countNoun(1, invoices, 'en')).toBe('1 invoice')
    expect(countNoun(2, invoices, 'en')).toBe('2 invoices')
    expect(countNoun(1250, invoices, 'en')).toBe('1,250 invoices')
  })
})
