import type { Id } from '@/types'
import type { QuoteInput, QuoteStatus, QuoteSummary } from '../types'

/**
 * Quotes / fee proposals (عروض الأسعار). No journal entry: a quote is an offer.
 * Suggested REST mapping:
 *   list       GET    /api/quotes?clientId
 *   get        GET    /api/quotes/:id
 *   create     POST   /api/quotes                 → number QUO-yyyy-nnnn
 *   update     PUT    /api/quotes/:id             (draft / sent only)
 *   setStatus  POST   /api/quotes/:id/status      { status }
 *   remove     DELETE /api/quotes/:id             (draft only)
 * Conversion to an invoice is POST /api/quotes/:id/invoice (invoices repository).
 */
export interface QuotesRepository {
  list(filter?: { clientId?: Id }): Promise<QuoteSummary[]>
  get(id: Id): Promise<QuoteSummary>
  create(input: QuoteInput): Promise<QuoteSummary>
  update(id: Id, input: QuoteInput): Promise<QuoteSummary>
  setStatus(id: Id, status: QuoteStatus): Promise<QuoteSummary>
  remove(id: Id): Promise<void>
}
