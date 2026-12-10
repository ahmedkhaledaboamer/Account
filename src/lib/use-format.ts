import { useMemo } from 'react'
import type { ISODate } from '@/types'
import { formatDate, formatDateTime, formatMonthYear, type DateStyle } from './dates'
import { countNoun, formatInteger, formatNumber, formatPercent } from './format'
import type { PluralForms } from './i18n-text'
import { formatMoney, type FormatMoneyOptions, type Fils } from './money'
import { useFormatStyle } from './preferences'

/**
 * Formatters bound to the UI language. Use inside components so the UI re-renders
 * when the language changes.
 * `digits` is the Intl locale style: 'latn' (Arabic UI) or 'en'.
 */
export function useFormat() {
  const digits = useFormatStyle()
  return useMemo(
    () => ({
      digits,
      money: (amount: Fils, options?: Omit<FormatMoneyOptions, 'digits'>) =>
        formatMoney(amount, { digits, ...options }),
      number: (value: number, options?: Intl.NumberFormatOptions) =>
        formatNumber(value, digits, options),
      integer: (value: number) => formatInteger(value, digits),
      count: (value: number, forms: PluralForms) => countNoun(value, forms, digits),
      percent: (percent: number, fractionDigits?: number) =>
        formatPercent(percent, digits, fractionDigits),
      date: (value: ISODate | Date, style?: DateStyle) => formatDate(value, digits, style),
      dateTime: (value: string | Date) => formatDateTime(value, digits),
      monthYear: (value: ISODate | Date) => formatMonthYear(value, digits),
    }),
    [digits],
  )
}

export type Formatters = ReturnType<typeof useFormat>
