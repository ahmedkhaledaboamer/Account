import { z } from 'zod'
import { TRUST_TRANSACTION_KINDS } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import { zEnumSelect, zISODate, zMoney, zOptionalText, zRequiredSelect } from '@/lib/validation'
import type { TrustTransactionInput } from '../types'
import { t } from '@/lib/i18n'

export const trustFormSchema = z
  .object({
    kind: zEnumSelect(TRUST_TRANSACTION_KINDS),
    clientId: zRequiredSelect(),
    caseId: z.string(),
    date: zISODate(),
    amount: zMoney(),
    trustAccountId: zRequiredSelect(),
    firmAccountId: z.string(),
    memo: zOptionalText(300),
    reference: zOptionalText(60),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'apply_to_fees' && !v.firmAccountId)
      ctx.addIssue({
        code: 'custom',
        path: ['firmAccountId'],
        message: t(
          'اختر حساب المكتب المستلم للأتعاب',
          'Choose the firm account that receives the fees',
        ),
      })
  })

export type TrustFormValues = z.input<typeof trustFormSchema>

export function toTrustInput(v: z.output<typeof trustFormSchema>): TrustTransactionInput {
  return {
    kind: v.kind as TrustTransactionInput['kind'],
    clientId: v.clientId,
    date: v.date,
    amount: v.amount as Fils,
    trustAccountId: v.trustAccountId,
    ...(v.caseId ? { caseId: v.caseId } : {}),
    ...(v.kind === 'apply_to_fees' && v.firmAccountId ? { firmAccountId: v.firmAccountId } : {}),
    ...(v.memo ? { memo: v.memo } : {}),
    ...(v.reference ? { reference: v.reference } : {}),
  }
}
