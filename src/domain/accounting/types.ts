/**
 * Core accounting model. Pure data — no React, no I/O.
 * Amounts are integer fils (see `@/lib/money`).
 */
import type { Fils } from '@/lib/money'
import type { ISODate, ISODateTime, Id } from '@/types'

export const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'] as const
export type AccountType = (typeof ACCOUNT_TYPES)[number]

export type NormalSide = 'debit' | 'credit'

/** Side on which an account type's balance normally increases. */
export const NORMAL_SIDE: Record<AccountType, NormalSide> = {
  asset: 'debit',
  expense: 'debit',
  liability: 'credit',
  equity: 'credit',
  revenue: 'credit',
}

/** First digit of the code for each top-level type (1 أصول … 5 مصروفات). */
export const TYPE_ROOT_CODE: Record<AccountType, string> = {
  asset: '1',
  liability: '2',
  equity: '3',
  revenue: '4',
  expense: '5',
}

/**
 * Tags mark accounts the system relies on (auto-posting, dashboards, trust
 * segregation). Tagged accounts can't be deleted, deactivated or re-typed.
 * A tag on a group account means "this account and its sub-accounts".
 */
export const SYSTEM_TAGS = [
  'bank', // firm bank accounts (group)
  'cash', // petty cash (group)
  'receivables', // العملاء — أتعاب مستحقة (sub-ledger by client)
  'trust_bank', // bank account holding client money (asset)
  'trust_liability', // أمانات الغير — owed back to clients (sub-ledger by client)
  'vat_input', // VAT recoverable on purchases
  'payables', // الموردون
  'vat_output', // VAT payable on fees
  'corporate_tax', // UAE corporate tax payable
  'accrued_expenses', // مصروفات مستحقة (group)
  'capital', // رأس المال
  'partners_current', // جاري الشركاء (group; one sub-account per partner)
  'current_year_earnings', // أرباح العام
  'fees_revenue', // أتعاب القضايا (group)
  'court_fees', // رسوم المحاكم
] as const
export type SystemAccountTag = (typeof SYSTEM_TAGS)[number]

export interface Account {
  id: Id
  /** Hierarchical numeric code: child codes start with the parent's code. */
  code: string
  /** Arabic name (the books' primary language). */
  name: string
  /** English name, shown when the UI is in English (falls back to `name`). */
  nameEn?: string
  type: AccountType
  parentId: Id | null
  /** Group (header) accounts aggregate children and cannot receive postings. */
  isGroup: boolean
  isActive: boolean
  tag?: SystemAccountTag
  description?: string
  descriptionEn?: string
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

export type EntryStatus = 'draft' | 'posted'

export type EntrySourceType =
  'manual' | 'opening' | 'invoice' | 'receipt' | 'payment' | 'trust' | 'partner' | 'reversal'

export interface EntrySource {
  type: EntrySourceType
  /** Id of the originating document (invoice, receipt…), if any. */
  id?: Id
  /** Human number of the originating document, e.g. INV-2026-0001. */
  number?: string
}

export interface JournalLine {
  id: Id
  accountId: Id
  /** Exactly one of debit/credit is > 0, the other is 0. */
  debit: Fils
  credit: Fils
  memo?: string
  /** Sub-ledger dimensions. */
  clientId?: Id
  caseId?: Id
  partnerId?: Id
}

export interface JournalEntry {
  id: Id
  /** Assigned on posting (JE-2026-0001); drafts have no number. */
  number: string | null
  date: ISODate
  memo: string
  reference?: string
  status: EntryStatus
  source: EntrySource
  lines: JournalLine[]
  /** Set on a reversal entry: the entry it reverses. */
  reversalOfId?: Id
  /** Set on an original entry once reversed (lines stay untouched). */
  reversedById?: Id
  createdAt: ISODateTime
  updatedAt: ISODateTime
  postedAt?: ISODateTime
}

/** Debit/credit totals for an account or entry. */
export interface SideTotals {
  debit: Fils
  credit: Fils
}
