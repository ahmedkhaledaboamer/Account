import { z } from 'zod'
import { zEmail, zEnumSelect, zNameIn, zOptionalText, zPhone } from '@/lib/validation'
import type { Client, ClientInput } from '../types'
import { msg } from '@/lib/i18n'

export const clientFormSchema = z.object({
  kind: zEnumSelect(['individual', 'company']),
  name: zNameIn('ar'),
  nameEn: zNameIn('en'),
  idNumber: zOptionalText(40),
  trn: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || /^\d{15}$/.test(v),
      msg('الرقم الضريبي (TRN) يتكون من 15 رقمًا', 'The TRN must be 15 digits'),
    ),
  phone: zPhone(),
  email: zEmail(),
  address: zOptionalText(300),
  notes: zOptionalText(1000),
})

export type ClientFormValues = z.input<typeof clientFormSchema>

export function clientToFormValues(client?: Client): ClientFormValues {
  return {
    kind: client?.kind ?? 'individual',
    name: client?.name ?? '',
    nameEn: client?.nameEn ?? '',
    idNumber: client?.idNumber ?? '',
    trn: client?.trn ?? '',
    phone: client?.phone ?? '',
    email: client?.email ?? '',
    address: client?.address ?? '',
    notes: client?.notes ?? '',
  }
}

export function toClientInput(values: z.output<typeof clientFormSchema>): ClientInput {
  return { ...values, kind: values.kind as ClientInput['kind'] }
}
