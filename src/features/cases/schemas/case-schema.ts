import { z } from 'zod'
import { todayISO } from '@/lib/dates'
import type { Fils } from '@/lib/money'
import {
  zEnumSelect,
  zISODate,
  zOptionalISODate,
  zOptionalMoney,
  zOptionalText,
  zRequiredSelect,
  zRequiredText,
} from '@/lib/validation'
import type { Id } from '@/types'
import type { Case, CaseInput } from '../types'
import { t } from '@/lib/i18n'

export const caseFormSchema = z
  .object({
    clientId: zRequiredSelect(),
    title: zRequiredText(200),
    type: zEnumSelect(['civil', 'criminal', 'commercial', 'personal_status']),
    stage: zEnumSelect(['pre_litigation', 'first_instance', 'appeal', 'cassation', 'execution']),
    status: zEnumSelect(['open', 'suspended', 'judged', 'closed']),
    court: zOptionalText(150),
    courtCaseNo: zOptionalText(60),
    opponent: zOptionalText(150),
    openedAt: zISODate(),
    closedAt: zOptionalISODate(),
    agreedFee: zOptionalMoney(),
    notes: zOptionalText(1000),
  })
  .superRefine((v, ctx) => {
    if (v.closedAt && v.closedAt < v.openedAt)
      ctx.addIssue({
        code: 'custom',
        path: ['closedAt'],
        message: t('تاريخ الإغلاق قبل تاريخ الفتح', 'The closing date is before the opening date'),
      })
    if (v.status === 'closed' && !v.closedAt)
      ctx.addIssue({
        code: 'custom',
        path: ['closedAt'],
        message: t('أدخل تاريخ إغلاق الملف', 'Enter the case closing date'),
      })
    if (v.agreedFee !== null && v.agreedFee < 0)
      ctx.addIssue({
        code: 'custom',
        path: ['agreedFee'],
        message: t('لا يُسمح بمبلغ سالب', "Negative amounts aren't allowed"),
      })
  })

export type CaseFormValues = z.input<typeof caseFormSchema>

export function caseToFormValues(c?: Case, defaultClientId?: Id): CaseFormValues {
  return {
    clientId: c?.clientId ?? defaultClientId ?? '',
    title: c?.title ?? '',
    type: c?.type ?? '',
    stage: c?.stage ?? 'first_instance',
    status: c?.status ?? 'open',
    court: c?.court ?? '',
    courtCaseNo: c?.courtCaseNo ?? '',
    opponent: c?.opponent ?? '',
    openedAt: c?.openedAt ?? todayISO(),
    closedAt: c?.closedAt ?? '',
    agreedFee: c?.agreedFee ?? null,
    notes: c?.notes ?? '',
  }
}

export function toCaseInput(v: z.output<typeof caseFormSchema>): CaseInput {
  return {
    clientId: v.clientId,
    title: v.title,
    type: v.type as CaseInput['type'],
    stage: v.stage as CaseInput['stage'],
    status: v.status as CaseInput['status'],
    openedAt: v.openedAt,
    ...(v.court ? { court: v.court } : {}),
    ...(v.courtCaseNo ? { courtCaseNo: v.courtCaseNo } : {}),
    ...(v.opponent ? { opponent: v.opponent } : {}),
    ...(v.closedAt ? { closedAt: v.closedAt } : {}),
    ...(v.agreedFee ? { agreedFee: v.agreedFee as Fils } : {}),
    ...(v.notes ? { notes: v.notes } : {}),
  }
}
