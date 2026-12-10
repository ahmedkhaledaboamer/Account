import type { Id } from '@/types'
import type { CancelInput, InvoiceDetail, InvoiceInput, InvoiceSummary } from '../types'

/**
 * Tax invoices (فواتير). Suggested REST mapping:
 *   list            GET    /api/invoices?clientId&caseId
 *   openForClient   GET    /api/clients/:id/open-invoices
 *   get             GET    /api/invoices/:id            (with payments)
 *   createDraft     POST   /api/invoices
 *   updateDraft     PUT    /api/invoices/:id
 *   deleteDraft     DELETE /api/invoices/:id
 *   issue           POST   /api/invoices/:id/issue      → number INV-yyyy-nnnn + journal entry
 *   createFromQuote POST   /api/quotes/:id/invoice      → draft invoice linked both ways
 *   cancel          POST   /api/invoices/:id/cancel     → reversal entry (only if unpaid)
 */
export interface InvoicesRepository {
  list(filter?: { clientId?: Id; caseId?: Id }): Promise<InvoiceSummary[]>
  openForClient(clientId: Id): Promise<InvoiceSummary[]>
  get(id: Id): Promise<InvoiceDetail>
  createDraft(input: InvoiceInput): Promise<InvoiceSummary>
  updateDraft(id: Id, input: InvoiceInput): Promise<InvoiceSummary>
  deleteDraft(id: Id): Promise<void>
  issue(id: Id): Promise<InvoiceSummary>
  createFromQuote(quoteId: Id): Promise<InvoiceSummary>
  cancel(id: Id, input: CancelInput): Promise<InvoiceSummary>
}
