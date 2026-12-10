import type { CancelInput } from '@/features/invoices'
import type { Id } from '@/types'
import type { PaymentInput, PaymentVoucher } from '../types'

/**
 * Payment vouchers (سندات الصرف). Creating one posts its journal entry at once.
 * Suggested REST mapping:
 *   list    GET  /api/payments?clientId&kind
 *   get     GET  /api/payments/:id
 *   create  POST /api/payments            → number PAY-yyyy-nnnn + journal entry
 *   cancel  POST /api/payments/:id/cancel → reversal entry
 * The server must refuse trust payments above the client's trust balance and
 * any payment that mixes trust and firm accounts.
 */
export interface PaymentsRepository {
  list(filter?: { clientId?: Id }): Promise<PaymentVoucher[]>
  get(id: Id): Promise<PaymentVoucher>
  create(input: PaymentInput): Promise<PaymentVoucher>
  cancel(id: Id, input: CancelInput): Promise<PaymentVoucher>
}
