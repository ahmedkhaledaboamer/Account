import type { StatusMap } from '@/components/common'
import type { ReceiptAllocation } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import type { ChequeInfo, ISODate, Id, PaymentMethod, Receipt, VoucherStatus } from '@/types'
import { L } from '@/lib/i18n'

export type { Receipt, ReceiptAllocation }

export interface ReceiptInput {
  date: ISODate
  purpose: 'fees' | 'trust'
  clientId: Id
  caseId?: Id
  amount: Fils
  method: PaymentMethod
  depositAccountId: Id
  cheque?: ChequeInfo
  reference?: string
  memo?: string
  /** fees only: invoice id → amount. Case is filled in by the server. */
  allocations: { invoiceId: Id; amount: Fils }[]
}

export interface ReceiptAllocationView extends ReceiptAllocation {
  invoiceNumber: string
}

export interface ReceiptDetail extends Receipt {
  allocationsView: ReceiptAllocationView[]
  /** Paid on account (not allocated to any invoice). */
  onAccount: Fils
}

export const RECEIPT_STATUS_MAP = {
  posted: { label: L('مُرحّل', 'Posted'), variant: 'success' },
  cancelled: { label: L('ملغى', 'Cancelled'), variant: 'outline' },
} satisfies StatusMap<VoucherStatus>

export const RECEIPT_PURPOSE_LABELS = {
  fees: L('سداد أتعاب', 'Fee payment'),
  trust: L('إيداع أمانة', 'Trust deposit'),
} as const
