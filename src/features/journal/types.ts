import type { StatusMap } from '@/components/common'
import type { EntryDisplayStatus, EntrySourceType } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'
import { L, type LocalizedText } from '@/lib/i18n'

export type {
  CaseFinancials,
  ClientSummary,
  EntryDisplayStatus,
  EntrySourceType,
  JournalEntry,
  JournalLine,
  Ledger,
  LedgerRow,
  Statement,
  StatementRow,
  TrialBalance,
  TrialBalanceRow,
} from '@/domain/accounting'

export interface JournalLineInput {
  accountId: Id
  debit: Fils
  credit: Fils
  memo?: string
  clientId?: Id
  caseId?: Id
  partnerId?: Id
}

export interface JournalEntryInput {
  date: ISODate
  memo: string
  reference?: string
  lines: JournalLineInput[]
}

export interface ReverseEntryInput {
  date: ISODate
  memo?: string
}

export interface DateRangeFilter {
  from?: ISODate
  to?: ISODate
}

export interface EntryListFilter {
  clientId?: Id
  caseId?: Id
}

/** receivable = fees owed to the firm (كشف حساب); trust = client money held (أمانات). */
export type StatementKind = 'receivable' | 'trust'

export interface StatementRequest {
  kind: StatementKind
  clientId?: Id
  caseId?: Id
  range?: DateRangeFilter
}

export const ENTRY_STATUS_MAP = {
  draft: { label: L('مسودة', 'Draft'), variant: 'secondary' },
  posted: { label: L('مُرحّل', 'Posted'), variant: 'success' },
  reversed: { label: L('معكوس', 'Reversed'), variant: 'outline' },
  reversal: { label: L('قيد عكسي', 'Reversal entry'), variant: 'warning' },
} satisfies StatusMap<EntryDisplayStatus>

export const ENTRY_SOURCE_LABELS: Record<EntrySourceType, LocalizedText> = {
  manual: L('يدوي', 'Manual'),
  opening: L('افتتاحي', 'Opening'),
  invoice: L('فاتورة', 'Invoice'),
  receipt: L('سند قبض', 'Receipt voucher'),
  payment: L('سند صرف', 'Payment voucher'),
  trust: L('أمانات', 'Trust'),
  partner: L('حركة شريك', 'Partner transaction'),
  reversal: L('عكسي', 'Reversal'),
}
