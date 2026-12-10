import { z } from 'zod'
import { zISODate, zMoney, zNameIn, zOptionalText } from '@/lib/validation'
import { msg } from '@/lib/i18n'

export const partnerFormSchema = z.object({
  name: zNameIn('ar', 120),
  nameEn: zNameIn('en', 120),
  sharePercent: z
    .number()
    .min(0, msg('النسبة لا تقل عن 0', "The share can't be less than 0"))
    .max(100, msg('النسبة لا تزيد على 100', "The share can't be more than 100"))
    .nullable()
    .refine((v) => v !== null, msg('أدخل نسبة الشريك', "Enter the partner's share"))
    .transform((v) => v ?? 0),
  isActive: z.boolean(),
})
export type PartnerFormValues = z.input<typeof partnerFormSchema>

export const depositFormSchema = z.object({
  date: zISODate(),
  amount: zMoney(),
  accountId: z.string().min(1, msg('اختر الحساب المستلم', 'Choose the receiving account')),
  method: z.enum(['cash', 'bank_transfer', 'cheque', 'card']),
  reference: zOptionalText(60),
  memo: zOptionalText(300),
})
export type DepositFormValues = z.input<typeof depositFormSchema>
