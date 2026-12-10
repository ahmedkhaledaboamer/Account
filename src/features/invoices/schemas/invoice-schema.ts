import { z } from 'zod'
import type { Fils } from '@/lib/money'
import { zISODate, zOptionalText, zRequiredSelect } from '@/lib/validation'
import type { InvoiceInput } from '../types'
import { msg, t } from '@/lib/i18n'

/** Line drafts are edited by a controlled component; validated here as a whole. */
export const documentLineSchema = z.object({
  uid: z.string(),
  description: z
    .string()
    .trim()
    .min(1, msg('أدخل بيان البند', 'Enter the line description'))
    .max(300),
  amount: z.custom<Fils | null>(
    (v) => typeof v === 'number' && Number.isSafeInteger(v) && v > 0,
    msg('أدخل مبلغ البند', 'Enter the line amount'),
  ),
  revenueAccountId: z.string().min(1, msg('اختر حساب الإيراد', 'Choose the revenue account')),
})

export const documentLinesSchema = z
  .array(documentLineSchema)
  .min(1, msg('أضف بندًا واحدًا على الأقل', 'Add at least one line'))

export const invoiceFormSchema = z
  .object({
    clientId: zRequiredSelect(),
    caseId: z.string(),
    subject: zOptionalText(200),
    date: zISODate(),
    dueDate: zISODate(),
    vatEnabled: z.boolean(),
    lines: documentLinesSchema,
    notes: zOptionalText(1000),
  })
  .superRefine((v, ctx) => {
    if (v.dueDate && v.date && v.dueDate < v.date)
      ctx.addIssue({
        code: 'custom',
        path: ['dueDate'],
        message: t('تاريخ الاستحقاق قبل تاريخ الفاتورة', 'The due date is before the invoice date'),
      })
  })

export type InvoiceFormValues = z.input<typeof invoiceFormSchema>

export function toInvoiceInput(
  v: z.output<typeof invoiceFormSchema>,
  vatRateBp: number,
): InvoiceInput {
  return {
    clientId: v.clientId,
    ...(v.caseId ? { caseId: v.caseId } : {}),
    ...(v.subject ? { subject: v.subject } : {}),
    date: v.date,
    dueDate: v.dueDate,
    vat: { enabled: v.vatEnabled, rateBp: vatRateBp },
    lines: v.lines.map((l) => ({
      description: l.description,
      amount: l.amount as Fils,
      revenueAccountId: l.revenueAccountId,
    })),
    ...(v.notes ? { notes: v.notes } : {}),
  }
}

/** First validation message for the lines array (shown under the editor). */
export function linesErrorMessage(errors: unknown[]): string | undefined {
  for (const e of errors) {
    if (typeof e === 'string') return e
    if (e && typeof e === 'object' && 'message' in e)
      return String((e as { message: unknown }).message)
  }
  return undefined
}
