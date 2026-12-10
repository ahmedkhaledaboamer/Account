/**
 * Zod setup + reusable schemas with bilingual messages.
 * `configureZodLocale()` is called once at startup so Zod's built-in messages follow
 * the UI language too. Messages are resolved when validating, in the current language.
 */
import { z } from 'zod'
import { isISODate } from './dates'
import { getLang, L, t, type Lang, type LocalizedText } from './i18n'
import { isFils, type Fils } from './money'
import type { ISODate } from '@/types'

let configured = false
export function configureZodLocale(): void {
  if (configured) return
  const ar = z.locales.ar().localeError
  const en = z.locales.en().localeError
  z.config({ localeError: (issue) => (getLang() === 'ar' ? ar(issue) : en(issue)) })
  configured = true
}

export const MESSAGES = {
  required: L('هذا الحقل مطلوب', 'This field is required'),
  invalidAmount: L('أدخل مبلغًا صحيحًا', 'Enter a valid amount'),
  amountRequired: L('المبلغ مطلوب', 'Amount is required'),
  amountPositive: L('المبلغ يجب أن يكون أكبر من صفر', 'Amount must be greater than zero'),
  amountNonNegative: L('المبلغ لا يمكن أن يكون سالبًا', 'Amount cannot be negative'),
  dateRequired: L('التاريخ مطلوب', 'Date is required'),
  invalidDate: L('تاريخ غير صالح', 'Invalid date'),
  selectRequired: L('يرجى الاختيار من القائمة', 'Choose an option from the list'),
  invalidEmail: L('بريد إلكتروني غير صالح', 'Invalid email address'),
  invalidPhone: L('رقم هاتف غير صالح', 'Invalid phone number'),
  tooLong: (max: number) => L(`الحد الأقصى ${max} حرفًا`, `At most ${max} characters`),
} as const

/** Zod error param resolved at validation time in the current language. */
export function err(text: LocalizedText): { error: () => string } {
  return { error: () => t(text) }
}

/** Non-empty trimmed text. */
export function zRequiredText(max = 200) {
  return z
    .string()
    .trim()
    .min(1, err(MESSAGES.required))
    .max(max, err(MESSAGES.tooLong(max)))
}

/**
 * A name kept in both languages (accounts, clients): the one in the current UI
 * language is required, the other optional. On save, a missing Arabic name falls
 * back to the English one so the canonical `name` is never empty.
 */
export function zNameIn(lang: Lang, max = 150) {
  return zOptionalText(max).refine((v) => getLang() !== lang || v !== '', err(MESSAGES.required))
}

/** Optional text: '' is allowed (form inputs never produce undefined). */
export function zOptionalText(max = 1000) {
  return z
    .string()
    .trim()
    .max(max, err(MESSAGES.tooLong(max)))
}

/** Required choice from a select/combobox ('' = nothing chosen). */
export function zRequiredSelect() {
  return z.string().min(1, err(MESSAGES.selectRequired))
}

/** Required choice from a fixed enum, with '' meaning "not chosen yet". */
export function zEnumSelect<const T extends readonly [string, ...string[]]>(values: T) {
  return z
    .union([z.enum(values), z.literal('')])
    .refine((v) => v !== '', err(MESSAGES.selectRequired))
}

interface MoneyRules {
  /** Allow 0. Default false. */
  allowZero?: boolean
  /** Allow negatives. Default false. */
  allowNegative?: boolean
}

/**
 * Money field schema. Input is `Fils | null` (null = empty/invalid text in
 * MoneyInput); output is guaranteed `Fils`.
 */
export function zMoney({ allowZero = false, allowNegative = false }: MoneyRules = {}) {
  return z
    .custom<Fils | null>((v) => v === null || isFils(v), err(MESSAGES.invalidAmount))
    .refine((v) => v !== null, err(MESSAGES.amountRequired))
    .refine((v) => v === null || allowNegative || v >= 0, err(MESSAGES.amountNonNegative))
    .refine((v) => v === null || allowZero || v !== 0, err(MESSAGES.amountPositive))
    .transform((v) => v as Fils)
}

/** Optional money: null stays null. */
export function zOptionalMoney() {
  return z.custom<Fils | null>((v) => v === null || isFils(v), err(MESSAGES.invalidAmount))
}

/** Required ISO date (yyyy-MM-dd); '' = empty. */
export function zISODate() {
  return z
    .string()
    .min(1, err(MESSAGES.dateRequired))
    .refine((v) => isISODate(v), err(MESSAGES.invalidDate))
    .transform((v) => v as ISODate)
}

export function zOptionalISODate() {
  return z.string().refine((v) => v === '' || isISODate(v), err(MESSAGES.invalidDate))
}

export function zEmail() {
  return z.union([z.literal(''), z.email(err(MESSAGES.invalidEmail))])
}

/** Phone numbers (UAE +971 / local 05x…); Arabic digits accepted. */
export function zPhone() {
  return z
    .string()
    .trim()
    .refine((v) => v === '' || /^\+?[0-9٠-٩\s-]{7,16}$/.test(v), err(MESSAGES.invalidPhone))
}
