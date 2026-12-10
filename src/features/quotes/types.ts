import type { StatusMap } from '@/components/common'
import type { DocumentTotals, Installment, VatSpec } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import type { CaseType, ISODate, Id, Quote, QuoteStatus } from '@/types'
import { L } from '@/lib/i18n'

export type { Installment, Quote, QuoteStatus }

export interface QuoteInput {
  clientId: Id
  caseId?: Id
  caseType?: CaseType
  title: string
  date: ISODate
  validUntil: ISODate
  lines: { id?: Id; description: string; amount: Fils; revenueAccountId: Id }[]
  vat: VatSpec
  installments: Installment[]
  terms?: string
  notes?: string
}

export type QuoteDisplayStatus = 'draft' | 'sent' | 'accepted' | 'invoiced' | 'rejected' | 'expired'

export interface QuoteSummary extends Quote {
  totals: DocumentTotals
  displayStatus: QuoteDisplayStatus
}

export const QUOTE_STATUS_MAP = {
  draft: { label: L('مسودة', 'Draft'), variant: 'secondary' },
  sent: { label: L('مُرسل', 'Sent'), variant: 'info' },
  accepted: { label: L('مقبول', 'Accepted'), variant: 'success' },
  invoiced: { label: L('تمت فوترته', 'Invoiced'), variant: 'success' },
  rejected: { label: L('مرفوض', 'Rejected'), variant: 'outline' },
  expired: { label: L('منتهي الصلاحية', 'Expired'), variant: 'warning' },
} satisfies StatusMap<QuoteDisplayStatus>
