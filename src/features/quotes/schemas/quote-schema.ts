import { z } from 'zod'
import { documentLinesSchema } from '@/features/invoices'
import type { Fils } from '@/lib/money'
import { zISODate, zOptionalText, zRequiredSelect, zRequiredText } from '@/lib/validation'
import type { CaseType } from '@/types'
import type { QuoteInput } from '../types'
import { t } from '@/lib/i18n'

export const installmentDraftSchema = z.object({
  uid: z.string(),
  dueDate: z.string(),
  amount: z.custom<Fils | null>(),
  note: z.string(),
})

export const quoteFormSchema = z
  .object({
    clientId: zRequiredSelect(),
    caseId: z.string(),
    caseType: z.string(),
    title: zRequiredText(200),
    date: zISODate(),
    validUntil: zISODate(),
    vatEnabled: z.boolean(),
    lines: documentLinesSchema,
    installments: z.array(installmentDraftSchema),
    terms: zOptionalText(2000),
    notes: zOptionalText(1000),
  })
  .superRefine((v, ctx) => {
    if (v.validUntil && v.date && v.validUntil < v.date)
      ctx.addIssue({
        code: 'custom',
        path: ['validUntil'],
        message: t('تاريخ الانتهاء قبل تاريخ العرض', 'The expiry date is before the quote date'),
      })
    v.installments.forEach((i, idx) => {
      if (!i.dueDate)
        ctx.addIssue({
          code: 'custom',
          path: ['installments', idx, 'dueDate'],
          message: t('أدخل تاريخ الدفعة', 'Enter the installment date'),
        })
      if (!i.amount || i.amount <= 0)
        ctx.addIssue({
          code: 'custom',
          path: ['installments', idx, 'amount'],
          message: t('أدخل مبلغ الدفعة', 'Enter the installment amount'),
        })
    })
  })

export type QuoteFormValues = z.input<typeof quoteFormSchema>
export type InstallmentDraft = QuoteFormValues['installments'][number]

export function toQuoteInput(v: z.output<typeof quoteFormSchema>, vatRateBp: number): QuoteInput {
  return {
    clientId: v.clientId,
    ...(v.caseId ? { caseId: v.caseId } : {}),
    ...(v.caseType ? { caseType: v.caseType as CaseType } : {}),
    title: v.title,
    date: v.date,
    validUntil: v.validUntil,
    vat: { enabled: v.vatEnabled, rateBp: vatRateBp },
    lines: v.lines.map((l) => ({
      description: l.description,
      amount: l.amount as Fils,
      revenueAccountId: l.revenueAccountId,
    })),
    installments: v.installments.map((i) => ({
      dueDate: i.dueDate,
      amount: i.amount as Fils,
      ...(i.note.trim() ? { note: i.note.trim() } : {}),
    })),
    ...(v.terms ? { terms: v.terms } : {}),
    ...(v.notes ? { notes: v.notes } : {}),
  }
}
