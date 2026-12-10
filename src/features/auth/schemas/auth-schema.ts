import { z } from 'zod'
import { msg } from '@/lib/i18n'
import { zNameIn, zOptionalText, zPhone } from '@/lib/validation'

const zRequiredEmail = () =>
  z
    .string()
    .trim()
    .min(1, msg('أدخل البريد الإلكتروني', 'Enter your email'))
    .pipe(z.email(msg('بريد إلكتروني غير صحيح', 'Enter a valid email address')))

export const signInSchema = z.object({
  email: zRequiredEmail(),
  password: z.string().min(1, msg('أدخل كلمة المرور', 'Enter your password')),
  remember: z.boolean(),
})
export type SignInFormValues = z.input<typeof signInSchema>

export const profileSchema = z.object({
  name: zNameIn('ar', 120),
  nameEn: zNameIn('en', 120),
  email: zRequiredEmail(),
  phone: zPhone(),
  jobTitle: zOptionalText(80),
})
export type ProfileFormValues = z.input<typeof profileSchema>

export const passwordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, msg('أدخل كلمة المرور الحالية', 'Enter your current password')),
    newPassword: z
      .string()
      .min(8, msg('8 أحرف على الأقل', 'At least 8 characters'))
      .refine(
        (v) => /\p{L}/u.test(v) && /\p{N}/u.test(v),
        msg('استخدم حروفًا وأرقامًا معًا', 'Use both letters and numbers'),
      ),
    confirmPassword: z.string(),
  })
  .refine((v) => v.confirmPassword === v.newPassword, {
    path: ['confirmPassword'],
    ...msg('كلمتا المرور غير متطابقتين', "The passwords don't match"),
  })
  .refine((v) => v.newPassword === '' || v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    ...msg('اختر كلمة مرور مختلفة عن الحالية', 'Choose a password different from the current one'),
  })
export type PasswordFormValues = z.input<typeof passwordSchema>
