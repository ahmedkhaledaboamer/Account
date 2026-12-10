import { afterEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { displayName, getLang, L, msg, plural, t } from './i18n'
import { pickName, pickText } from './i18n-text'
import { usePreferences } from './preferences'
import { configureZodLocale, zNameIn, zRequiredText } from './validation'

const setLang = (language: 'ar' | 'en') => usePreferences.setState({ language })

afterEach(() => setLang('ar'))

describe('t', () => {
  it('defaults to Arabic', () => {
    expect(getLang()).toBe('ar')
    expect(t('الفواتير', 'Invoices')).toBe('الفواتير')
  })

  it('follows the language preference at call time', () => {
    const label = L('مسودة', 'Draft')
    setLang('en')
    expect(t('الفواتير', 'Invoices')).toBe('Invoices')
    expect(t(label)).toBe('Draft')
    setLang('ar')
    expect(t(label)).toBe('مسودة')
  })

  it('passes plain strings through', () => {
    setLang('en')
    expect(t('INV-2026-0001')).toBe('INV-2026-0001')
  })
})

describe('msg', () => {
  it('resolves Zod messages when validating, not when the schema is built', () => {
    const schema = z.string().min(1, msg('مطلوب', 'Required'))
    expect(schema.safeParse('').error?.issues[0]?.message).toBe('مطلوب')
    setLang('en')
    expect(schema.safeParse('').error?.issues[0]?.message).toBe('Required')
  })
})

describe('names', () => {
  const account = { name: 'البنك', nameEn: 'Bank' }
  it('shows the English name in English, with an Arabic fallback', () => {
    expect(displayName(account)).toBe('البنك')
    setLang('en')
    expect(displayName(account)).toBe('Bank')
    expect(displayName({ name: 'منى' })).toBe('منى')
    expect(pickName({ name: 'منى', nameEn: '' }, 'en')).toBe('منى')
  })
})

describe('plural / pickText', () => {
  it('builds both languages', () => {
    const forms = plural(
      { one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يومًا' },
      { one: 'day', other: 'days' },
    )
    expect(forms.en.other).toBe('days')
    expect(pickText(L('أ', 'A'), 'en')).toBe('A')
    expect(pickText('plain', 'ar')).toBe('plain')
  })
})

describe('validation messages', () => {
  configureZodLocale()

  it('localizes custom and built-in messages', () => {
    const required = zRequiredText()
    expect(required.safeParse('').error?.issues[0]?.message).toBe('هذا الحقل مطلوب')
    setLang('en')
    expect(required.safeParse('').error?.issues[0]?.message).toBe('This field is required')
    // Zod's own locale follows the UI language too
    expect(z.number().safeParse('x').error?.issues[0]?.message).toMatch(/expected number/i)
  })

  it('requires the name in the current UI language only', () => {
    const schema = z.object({ name: zNameIn('ar'), nameEn: zNameIn('en') })
    expect(schema.safeParse({ name: '', nameEn: 'Bank' }).success).toBe(false)
    expect(schema.safeParse({ name: 'البنك', nameEn: '' }).success).toBe(true)
    setLang('en')
    expect(schema.safeParse({ name: '', nameEn: 'Bank' }).success).toBe(true)
    expect(schema.safeParse({ name: 'البنك', nameEn: '' }).success).toBe(false)
  })
})
