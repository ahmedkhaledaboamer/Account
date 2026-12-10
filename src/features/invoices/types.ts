import type { StatusMap } from '@/components/common'
import type {
  DocumentLine,
  DocumentTotals,
  InvoicePaymentState,
  VatSpec,
} from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import type { ISODate, Id, Invoice, InvoiceStatus } from '@/types'
import { L } from '@/lib/i18n'

export type { DocumentLine, DocumentTotals, Invoice, InvoiceStatus, VatSpec }

export interface InvoiceLineInput {
  id?: Id
  description: string
  amount: Fils
  revenueAccountId: Id
}

export interface InvoiceInput {
  clientId: Id
  caseId?: Id
  subject?: string
  date: ISODate
  dueDate: ISODate
  lines: InvoiceLineInput[]
  vat: VatSpec
  notes?: string
}

export interface InvoicePayment {
  receiptId: Id
  receiptNumber: string
  date: ISODate
  amount: Fils
}

/** Invoice with server-computed totals and collection status. */
export interface InvoiceSummary extends Invoice {
  totals: DocumentTotals
  paid: Fils
  balance: Fils
  paymentState: InvoicePaymentState
  displayStatus: InvoiceDisplayStatus
}

export interface InvoiceDetail extends InvoiceSummary {
  payments: InvoicePayment[]
}

export interface CancelInput {
  date: ISODate
  reason: string
}

export type InvoiceDisplayStatus = 'draft' | 'unpaid' | 'partial' | 'paid' | 'overdue' | 'cancelled'

export const INVOICE_STATUS_MAP = {
  draft: { label: L('مسودة', 'Draft'), variant: 'secondary' },
  unpaid: { label: L('غير مسددة', 'Unpaid'), variant: 'info' },
  partial: { label: L('مسددة جزئيًا', 'Partially paid'), variant: 'warning' },
  paid: { label: L('مسددة', 'Paid'), variant: 'success' },
  overdue: { label: L('متأخرة', 'Overdue'), variant: 'destructive' },
  cancelled: { label: L('ملغاة', 'Cancelled'), variant: 'outline' },
} satisfies StatusMap<InvoiceDisplayStatus>
