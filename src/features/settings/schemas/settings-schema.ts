import { z } from 'zod'
import { DOC_PREFIXES, type DocKind } from '@/lib/numbering'
import { zEmail, zISODate, zOptionalText, zPhone, zRequiredText } from '@/lib/validation'
import { msg, t } from '@/lib/i18n'

export const firmSettingsSchema = z.object({
  nameAr: zRequiredText(150),
  nameEn: zOptionalText(150),
  licenseNo: zRequiredText(40),
  licenseAuthority: zOptionalText(150),
  licenseAuthorityEn: zOptionalText(150),
  licenseExpiry: zISODate(),
  trn: z
    .string()
    .trim()
    .regex(/^\d{15}$/, msg('الرقم الضريبي (TRN) 15 رقمًا', 'The TRN is 15 digits')),
  addressAr: zOptionalText(300),
  addressEn: zOptionalText(300),
  phone: zPhone(),
  email: zEmail(),
  logoUrl: z.string().min(1, msg('أضف شعار المكتب', 'Add the firm logo')),
})
export type FirmSettingsValues = z.input<typeof firmSettingsSchema>

export const taxSettingsSchema = z.object({
  vatEnabled: z.boolean(),
  vatRate: z
    .number()
    .min(0, msg('النسبة لا تقل عن 0', "The share can't be less than 0"))
    .max(100, msg('النسبة لا تزيد على 100', "The share can't be more than 100"))
    .nullable()
    .refine((v) => v !== null, msg('أدخل نسبة الضريبة', 'Enter the VAT rate'))
    .transform((v) => v ?? 0),
  vatEffectiveFrom: zISODate(),
  periodAnchorMonth: z.string().min(1, msg('اختر الشهر', 'Choose the month')),
  periodMonths: z.enum(['1', '3']),
  fiscalYearStartMonth: z.string().min(1, msg('اختر الشهر', 'Choose the month')),
})
export type TaxSettingsValues = z.input<typeof taxSettingsSchema>

const KINDS = Object.keys(DOC_PREFIXES) as DocKind[]

export const numberingSettingsSchema = z
  .object({
    padding: z.enum(['3', '4', '5', '6']),
    prefixes: z.object(
      Object.fromEntries(
        KINDS.map((k) => [
          k,
          z
            .string()
            .trim()
            .toUpperCase()
            .regex(
              /^[A-Z][A-Z0-9]{0,5}$/,
              msg(
                'حروف إنجليزية كبيرة وأرقام (حتى 6)، تبدأ بحرف',
                'Capital English letters and digits (up to 6), starting with a letter',
              ),
            ),
        ]),
      ) as Record<DocKind, z.ZodString>,
    ),
  })
  .superRefine((v, ctx) => {
    const seen = new Map<string, DocKind>()
    for (const k of KINDS) {
      const p = v.prefixes[k]
      if (seen.has(p))
        ctx.addIssue({
          code: 'custom',
          path: ['prefixes', k],
          message: t('البادئة مستخدمة لمستند آخر', 'This prefix is used by another document type'),
        })
      else seen.set(p, k)
    }
  })
export type NumberingSettingsValues = z.input<typeof numberingSettingsSchema>
