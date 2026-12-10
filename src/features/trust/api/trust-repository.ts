import type { JournalEntry } from '@/domain/accounting'
import type { TrustTransactionInput } from '../types'

/**
 * Client trust money operations. Each call creates and posts ONE balanced
 * journal entry (source type "trust", numbered TRS-yyyy-nnnn).
 * Suggested REST mapping:  POST /api/trust/transactions
 * The server must refuse any transaction that makes a client's trust balance
 * negative, and any transfer that mixes trust and firm accounts.
 */
export interface TrustRepository {
  record(input: TrustTransactionInput): Promise<JournalEntry>
}
