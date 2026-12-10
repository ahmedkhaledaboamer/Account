import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { fils } from './money'
import {
  configureZodLocale,
  MESSAGES,
  zEnumSelect,
  zISODate,
  zMoney,
  zPhone,
  zRequiredText,
} from './validation'

configureZodLocale()

const firstMessage = (r: z.ZodSafeParseResult<unknown>) =>
  r.success ? null : r.error.issues[0]?.message

describe('validation schemas', () => {
  it('zMoney requires a positive amount by default', () => {
    expect(firstMessage(zMoney().safeParse(null))).toBe(MESSAGES.amountRequired.ar)
    expect(firstMessage(zMoney().safeParse(fils(0)))).toBe(MESSAGES.amountPositive.ar)
    expect(firstMessage(zMoney().safeParse(fils(-5)))).toBe(MESSAGES.amountNonNegative.ar)
    expect(firstMessage(zMoney().safeParse(1.5))).toBe(MESSAGES.invalidAmount.ar)
    expect(zMoney().parse(fils(1500))).toBe(1500)
    expect(zMoney({ allowZero: true }).parse(fils(0))).toBe(0)
    expect(zMoney({ allowNegative: true }).parse(fils(-10))).toBe(-10)
  })

  it('zISODate', () => {
    expect(firstMessage(zISODate().safeParse(''))).toBe(MESSAGES.dateRequired.ar)
    expect(firstMessage(zISODate().safeParse('2026-02-31'))).toBe(MESSAGES.invalidDate.ar)
    expect(zISODate().parse('2026-02-28')).toBe('2026-02-28')
  })

  it('zRequiredText trims', () => {
    expect(firstMessage(zRequiredText().safeParse('   '))).toBe(MESSAGES.required.ar)
    expect(zRequiredText().parse('  أحمد ')).toBe('أحمد')
  })

  it('zEnumSelect rejects empty choice', () => {
    const s = zEnumSelect(['civil', 'criminal'])
    expect(firstMessage(s.safeParse(''))).toBe(MESSAGES.selectRequired.ar)
    expect(s.parse('civil')).toBe('civil')
  })

  it('zPhone accepts Egyptian numbers in Arabic digits', () => {
    expect(zPhone().safeParse('01012345678').success).toBe(true)
    expect(zPhone().safeParse('٠١٠١٢٣٤٥٦٧٨').success).toBe(true)
    expect(zPhone().safeParse('abc').success).toBe(false)
  })

  it('built-in messages are Arabic after configuration', () => {
    const msg = firstMessage(z.number().safeParse('x'))
    expect(msg).toMatch(/[؀-ۿ]/)
  })
})
