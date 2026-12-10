import type { Id } from '@/types'
import type { CancelInput } from '@/features/invoices'
import type { Receipt, ReceiptDetail, ReceiptInput } from '../types'

/**
 * Receipt vouchers (سندات القبض). Creating one posts its journal entry at once.
 * Suggested REST mapping:
 *   list    GET  /api/receipts?clientId
 *   get     GET  /api/receipts/:id
 *   create  POST /api/receipts            → number RCV-yyyy-nnnn + journal entry
 *   cancel  POST /api/receipts/:id/cancel → reversal entry; invoice balances reopen
 */
export interface ReceiptsRepository {
  list(filter?: { clientId?: Id }): Promise<Receipt[]>
  get(id: Id): Promise<ReceiptDetail>
  create(input: ReceiptInput): Promise<Receipt>
  cancel(id: Id, input: CancelInput): Promise<Receipt>
}
