import { z } from 'zod'
import { PAYMENT_KINDS } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import {
  zEnumSelect,
  zISODate,
  zMoney,
  zOptionalMoney,
  zOptionalText,
  zRequiredText,
} from '@/lib/validation'
import type { PaymentMethod } from '@/types'
import { PAYMENT_KIND_COPY, type PaymentInput } from '../types'
import { msg, t } from '@/lib/i18n'

export const paymentFormSchema = z
  .object({
    kind: z.enum(PAYMENT_KINDS),
    payee: zRequiredText(150),
    date: zISODate(),
    method: zEnumSelect(['cash', 'bank_transfer', 'cheque', 'card']),
    payFromAccountId: z
      .string()
      .min(1, msg('اختر الحساب المدفوع منه', 'Choose the account to pay from')),
    debitAccountId: z.string(),
    vatAmount: zOptionalMoney(),
    clientId: z.string(),
    caseId: z.string(),
    amount: zMoney(),
    chequeNumber: z.string().trim(),
    chequeBank: z.string().trim(),
    chequeDueDate: z.string(),
    reference: zOptionalText(60),
    memo: zOptionalText(300),
  })
  .superRefine((v, ctx) => {
    const copy = PAYMENT_KIND_COPY[v.kind]
    if (copy.needsClient && !v.clientId)
      ctx.addIssue({
        code: 'custom',
        path: ['clientId'],
        message: t('اختر الموكل', 'Choose a client'),
      })
    if ((v.kind === 'office_expense' || v.kind === 'partner_drawing') && !v.debitAccountId)
      ctx.addIssue({
        code: 'custom',
        path: ['debitAccountId'],
        message:
          v.kind === 'office_expense'
            ? t('اختر حساب المصروف', 'Choose the expense account')
            : t('اختر حساب جاري الشريك', "Choose the partner's current account"),
      })
    if (v.vatAmount && v.amount && v.vatAmount >= v.amount)
      ctx.addIssue({
        code: 'custom',
        path: ['vatAmount'],
        message: t('الضريبة يجب أن تكون أقل من المبلغ', 'VAT must be less than the amount'),
      })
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
          message: t('أدخل تاريخ الاستحقاق', 'Enter the due date'),
        })
    }
  })

export type PaymentFormValues = z.input<typeof paymentFormSchema>

export function toPaymentInput(v: z.output<typeof paymentFormSchema>): PaymentInput {
  const usesDebit = v.kind === 'office_expense' || v.kind === 'partner_drawing'
  return {
    date: v.date,
    kind: v.kind,
    payee: v.payee,
    amount: v.amount,
    method: v.method as PaymentMethod,
    payFromAccountId: v.payFromAccountId,
    ...(usesDebit && v.debitAccountId ? { debitAccountId: v.debitAccountId } : {}),
    ...(v.kind === 'office_expense' && v.vatAmount ? { vatAmount: v.vatAmount as Fils } : {}),
    ...(v.kind !== 'partner_drawing' && v.clientId ? { clientId: v.clientId } : {}),
    ...(v.kind !== 'partner_drawing' && v.caseId ? { caseId: v.caseId } : {}),
    ...(v.method === 'cheque'
      ? { cheque: { number: v.chequeNumber, bank: v.chequeBank, dueDate: v.chequeDueDate } }
      : {}),
    ...(v.reference ? { reference: v.reference } : {}),
    ...(v.memo ? { memo: v.memo } : {}),
  }
}
