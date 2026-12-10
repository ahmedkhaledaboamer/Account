/**
 * Commercial documents (shared by the mock backend and several features).
 * Amounts are integer fils. Every non-draft document points at the journal
 * entry it generated; cancelling posts a reversal and keeps both for audit.
 */
import type {
  DocumentLine,
  Installment,
  PaymentKind,
  ReceiptAllocation,
  VatSpec,
} from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import type { AuditFields, ISODate, Id } from './common'
import type { CaseType } from './entities'

export type { DocumentLine, Installment, PaymentKind, ReceiptAllocation, VatSpec }

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected'

/** عرض سعر */
export interface Quote extends AuditFields {
  id: Id
  number: string
  clientId: Id
  caseId?: Id
  caseType?: CaseType
  title: string
  date: ISODate
  validUntil: ISODate
  lines: DocumentLine[]
  vat: VatSpec
  /** Payment schedule; empty = single payment on invoice. */
  installments: Installment[]
  terms?: string
  notes?: string
  status: QuoteStatus
  /** Set once converted to an invoice. */
  invoiceId?: Id
}

export type InvoiceStatus = 'draft' | 'issued' | 'cancelled'

/** فاتورة ضريبية */
export interface Invoice extends AuditFields {
  id: Id
  /** Assigned when issued (INV-2026-0001); drafts have none. */
  number: string | null
  clientId: Id
  caseId?: Id
  quoteId?: Id
  /** Printed under "بخصوص" (e.g. the accepted quote's title). */
  subject?: string
  date: ISODate
  dueDate: ISODate
  lines: DocumentLine[]
  vat: VatSpec
  notes?: string
  status: InvoiceStatus
  journalEntryId?: Id
  issuedAt?: string
  cancelledAt?: string
  cancelReason?: string
  reversalEntryId?: Id
}

export type PaymentMethod = 'cash' | 'bank_transfer' | 'cheque' | 'card'

export interface ChequeInfo {
  number: string
  bank: string
  dueDate: ISODate
}

export type VoucherStatus = 'posted' | 'cancelled'

interface VoucherBase extends AuditFields {
  id: Id
  number: string
  date: ISODate
  amount: Fils
  method: PaymentMethod
  cheque?: ChequeInfo
  reference?: string
  memo?: string
  status: VoucherStatus
  journalEntryId: Id
  cancelledAt?: string
  cancelReason?: string
  reversalEntryId?: Id
}

/** سند قبض */
export interface Receipt extends VoucherBase {
  purpose: 'fees' | 'trust'
  clientId: Id
  caseId?: Id
  depositAccountId: Id
  allocations: ReceiptAllocation[]
}

/** سند صرف */
export interface PaymentVoucher extends VoucherBase {
  kind: PaymentKind
  payee: string
  payFromAccountId: Id
  debitAccountId?: Id
  vatAmount?: Fils
  clientId?: Id
  caseId?: Id
  partnerId?: Id
}

/** شريك (full feature in Phase 5). */
export interface Partner {
  id: Id
  name: string
  /** English name, shown when the UI is in English. */
  nameEn?: string
  /** Sub-account under جاري الشركاء. */
  accountId: Id
  sharePercent: number
  isActive: boolean
}
