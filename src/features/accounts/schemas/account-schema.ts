import { z } from 'zod'
import { zNameIn, zOptionalText, zRequiredSelect } from '@/lib/validation'
import { msg } from '@/lib/i18n'

export const accountFormSchema = z.object({
  parentId: zRequiredSelect(),
  code: z
    .string()
    .trim()
    .min(1, msg('كود الحساب مطلوب', 'The account code is required'))
    .regex(
      /^\d+$/,
      msg('كود الحساب يجب أن يتكون من أرقام فقط', 'The account code must contain digits only'),
    ),
  name: zNameIn('ar', 120),
  nameEn: zNameIn('en', 120),
  isGroup: z.boolean(),
  description: zOptionalText(300),
  descriptionEn: zOptionalText(300),
})

export type AccountFormValues = z.input<typeof accountFormSchema>
