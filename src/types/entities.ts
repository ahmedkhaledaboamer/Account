/**
 * Shared business entities. They live here (not inside a feature) because the
 * mock backend and several features reference them; features re-export them.
 */
import type { Fils } from '@/lib/money'
import type { AuditFields, ISODate, Id } from './common'

export type ClientKind = 'individual' | 'company'

/** الموكل */
export interface Client extends AuditFields {
  id: Id
  /** Firm-internal code, e.g. CL-0007. */
  code: string
  kind: ClientKind
  name: string
  nameEn?: string
  /** Emirates ID / passport (individual) or trade licence no. (company). */
  idNumber?: string
  /** UAE tax registration number (companies registered for VAT). */
  trn?: string
  phone?: string
  email?: string
  address?: string
  notes?: string
  isActive: boolean
}

export type CaseType = 'civil' | 'criminal' | 'commercial' | 'personal_status'
export type CaseStage = 'first_instance' | 'appeal' | 'cassation' | 'execution' | 'pre_litigation'
export type CaseStatus = 'open' | 'suspended' | 'judged' | 'closed'

/** القضية / الملف */
export interface Case extends AuditFields {
  id: Id
  /** Firm file number, e.g. CS-2026-0003. */
  fileNo: string
  clientId: Id
  title: string
  type: CaseType
  stage: CaseStage
  status: CaseStatus
  court?: string
  /** Court case number (رقم الدعوى), e.g. 1234/2026 تجاري كلي. */
  courtCaseNo?: string
  opponent?: string
  openedAt: ISODate
  closedAt?: ISODate
  /** Agreed professional fee (excluding VAT), if fixed. */
  agreedFee?: Fils
  notes?: string
}
