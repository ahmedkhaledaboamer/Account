import { z } from 'zod'
import type { Fils } from '@/lib/money'
import { zISODate, zOptionalMoney, zOptionalText, zRequiredText } from '@/lib/validation'
import type { JournalEntryInput } from '../types'
import { msg, t } from '@/lib/i18n'

export const entryLineSchema = z
  .object({
    /** Client-side key for stable React rows. */
    uid: z.string(),
    accountId: z.string().min(1, msg('اختر الحساب', 'Choose an account')),
    debit: zOptionalMoney(),
    credit: zOptionalMoney(),
    memo: zOptionalText(200),
    /** Sub-ledger dimensions ('' = none). Required for trust lines (checked by the engine). */
    clientId: z.string(),
    caseId: z.string(),
  })
  .superRefine((line, ctx) => {
    const d = line.debit ?? 0
    const c = line.credit ?? 0
    if (d < 0 || c < 0)
      ctx.addIssue({
        code: 'custom',
        path: ['debit'],
        message: t('لا يُسمح بمبالغ سالبة', "Negative amounts aren't allowed"),
      })
    else if (d > 0 && c > 0)
      ctx.addIssue({
        code: 'custom',
        path: ['credit'],
        message: t('السطر إما مدين أو دائن', 'A line is either a debit or a credit'),
      })
    else if (d === 0 && c === 0)
      ctx.addIssue({
        code: 'custom',
        path: ['debit'],
        message: t('أدخل المبلغ', 'Enter the amount'),
      })
  })

export const entryFormSchema = z.object({
  date: zISODate(),
  memo: zRequiredText(300),
  reference: zOptionalText(60),
  lines: z
    .array(entryLineSchema)
    .min(2, msg('القيد يجب أن يحتوي على سطرين على الأقل', 'An entry needs at least two lines')),
})

export type EntryFormValues = z.input<typeof entryFormSchema>
export type EntryLineValues = EntryFormValues['lines'][number]

export function toEntryInput(values: z.output<typeof entryFormSchema>): JournalEntryInput {
  return {
    date: values.date,
    memo: values.memo,
    ...(values.reference ? { reference: values.reference } : {}),
    lines: values.lines.map((l) => ({
      accountId: l.accountId,
      debit: (l.debit ?? 0) as Fils,
      credit: (l.credit ?? 0) as Fils,
      ...(l.memo ? { memo: l.memo } : {}),
      ...(l.clientId ? { clientId: l.clientId } : {}),
      ...(l.caseId ? { caseId: l.caseId } : {}),
    })),
  }
}
