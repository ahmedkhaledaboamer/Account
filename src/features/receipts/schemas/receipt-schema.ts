import { z } from 'zod'
import { fils, sum, type Fils } from '@/lib/money'
import { zEnumSelect, zISODate, zMoney, zOptionalText, zRequiredSelect } from '@/lib/validation'
import type { PaymentMethod } from '@/types'
import type { ReceiptInput } from '../types'
import { t } from '@/lib/i18n'

export const METHODS = ['cash', 'bank_transfer', 'cheque', 'card'] as const

export const chequeFields = {
  chequeNumber: z.string().trim(),
  chequeBank: z.string().trim(),
  chequeDueDate: z.string(),
}

export const receiptFormSchema = z
  .object({
    purpose: z.enum(['fees', 'trust']),
    clientId: zRequiredSelect(),
    caseId: z.string(),
    date: zISODate(),
    method: zEnumSelect(METHODS),
    depositAccountId: zRequiredSelect(),
    amount: zMoney(),
    ...chequeFields,
    reference: zOptionalText(60),
    memo: zOptionalText(300),
    /** invoiceId → allocated amount */
    allocations: z.record(z.string(), z.custom<Fils | null>()),
  })
  .superRefine((v, ctx) => {
    if (v.method === 'cheque') {
      if (!v.chequeNumber)
        ctx.addIssue({
          code: 'custom',
          path: ['chequeNumber'],
          message: t('أدخل رقم الشيك', 'Enter the cheque number'),
        })
      if (!v.chequeBank)
        ctx.addIssue({
          code: 'custom',
          path: ['chequeBank'],
          message: t('أدخل اسم البنك', 'Enter the bank name'),
        })
      if (!v.chequeDueDate)
        ctx.addIssue({
          code: 'custom',
          path: ['chequeDueDate'],
          message: t('أدخل تاريخ استحقاق الشيك', "Enter the cheque's due date"),
        })
    }
    const allocated = sum(Object.values(v.allocations).map((a) => (a ?? 0) as Fils))
    if (v.purpose === 'fees' && v.amount && allocated > v.amount)
      ctx.addIssue({
        code: 'custom',
        path: ['amount'],
        message: t(
          'المبلغ أقل من مجموع المخصص للفواتير',
          'The amount is less than the total allocated to invoices',
        ),
      })
  })

export type ReceiptFormValues = z.input<typeof receiptFormSchema>

export function toReceiptInput(v: z.output<typeof receiptFormSchema>): ReceiptInput {
  return {
    date: v.date,
    purpose: v.purpose,
    clientId: v.clientId,
    ...(v.caseId ? { caseId: v.caseId } : {}),
    amount: v.amount,
    method: v.method as PaymentMethod,
    depositAccountId: v.depositAccountId,
    ...(v.method === 'cheque'
      ? { cheque: { number: v.chequeNumber, bank: v.chequeBank, dueDate: v.chequeDueDate } }
      : {}),
    ...(v.reference ? { reference: v.reference } : {}),
    ...(v.memo ? { memo: v.memo } : {}),
    allocations:
      v.purpose === 'fees'
        ? Object.entries(v.allocations)
            .filter(([, a]) => a && a > 0)
            .map(([invoiceId, a]) => ({ invoiceId, amount: fils(a ?? 0) }))
        : [],
  }
}
