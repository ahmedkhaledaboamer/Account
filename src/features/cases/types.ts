import type { StatusMap } from '@/components/common'
import type { Fils } from '@/lib/money'
import type { Case, CaseStage, CaseStatus, CaseType, ISODate, Id } from '@/types'
import { L, type LocalizedText } from '@/lib/i18n'

export type { Case, CaseStage, CaseStatus, CaseType }

export interface CaseInput {
  clientId: Id
  title: string
  type: CaseType
  stage: CaseStage
  status: CaseStatus
  court?: string
  courtCaseNo?: string
  opponent?: string
  openedAt: ISODate
  closedAt?: ISODate
  agreedFee?: Fils
  notes?: string
}

export const CASE_TYPE_LABELS: Record<CaseType, LocalizedText> = {
  civil: L('مدني', 'Civil'),
  criminal: L('جنائي', 'Criminal'),
  commercial: L('تجاري', 'Commercial'),
  personal_status: L('أحوال شخصية', 'Personal status'),
}

export const CASE_STAGE_LABELS: Record<CaseStage, LocalizedText> = {
  pre_litigation: L('قبل التقاضي / ودّي', 'Pre-litigation / amicable'),
  first_instance: L('ابتدائي', 'First instance'),
  appeal: L('استئناف', 'Appeal'),
  cassation: L('تمييز', 'Cassation'),
  execution: L('تنفيذ', 'Execution'),
}

export const CASE_STATUS_MAP = {
  open: { label: L('متداولة', 'Open'), variant: 'info' },
  suspended: { label: L('موقوفة', 'Suspended'), variant: 'warning' },
  judged: { label: L('محكوم فيها', 'Judgment issued'), variant: 'success' },
  closed: { label: L('مغلقة', 'Closed'), variant: 'outline' },
} satisfies StatusMap<CaseStatus>

/** Suggestions for the court field (free text is allowed). */
export const COURT_SUGGESTIONS = [
  L('محاكم دبي — المحكمة الابتدائية', 'Dubai Courts — Court of First Instance'),
  L('محاكم دبي — محكمة الاستئناف', 'Dubai Courts — Court of Appeal'),
  L('محاكم دبي — محكمة التمييز', 'Dubai Courts — Court of Cassation'),
  L('محاكم دبي — محكمة الأحوال الشخصية', 'Dubai Courts — Personal Status Court'),
  L('محاكم دبي — محكمة التنفيذ', 'Dubai Courts — Execution Court'),
  L('مركز فض المنازعات الإيجارية — دبي', 'Rental Disputes Centre — Dubai'),
  L('مركز التسوية الودية للمنازعات', 'Amicable Settlement of Disputes Centre'),
  L('النيابة العامة — دبي', 'Dubai Public Prosecution'),
  L('المحكمة الاتحادية', 'Federal Court'),
] as const

export const toOptions = <T extends string>(labels: Record<T, LocalizedText>) =>
  (Object.entries(labels) as [T, LocalizedText][]).map(([value, label]) => ({ value, label }))
