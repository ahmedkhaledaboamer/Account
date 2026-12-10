import type { Fils } from '@/lib/money'
import type { Id } from '@/types'
import type {
  CaseFinancials,
  ClientSummary,
  DateRangeFilter,
  EntryListFilter,
  JournalEntry,
  JournalEntryInput,
  Ledger,
  ReverseEntryInput,
  Statement,
  StatementRequest,
  TrialBalance,
} from '../types'

/**
 * Data contract for the general journal and derived books. Reports are
 * repository methods (not client-side computations) so a backend can compute
 * them in SQL. Suggested REST mapping:
 *   list            GET    /api/journal-entries
 *   get             GET    /api/journal-entries/:id
 *   createDraft     POST   /api/journal-entries            { status: 'draft' }
 *   updateDraft     PUT    /api/journal-entries/:id
 *   deleteDraft     DELETE /api/journal-entries/:id
 *   post            POST   /api/journal-entries/:id/post
 *   createAndPost   POST   /api/journal-entries            { status: 'posted' }
 *   reverse         POST   /api/journal-entries/:id/reverse
 *   getLedger       GET    /api/ledger/:accountId?from&to
 *   getTrialBalance GET    /api/reports/trial-balance?from&to&includeGroups
 *   getBalances     GET    /api/accounts/balances?from&to
 *   getStatement    GET    /api/clients/:id/statement?kind=receivable|trust&from&to (or /api/cases/:id/…)
 *   getClientSummaries GET /api/clients/balances
 *   getCaseFinancials  GET /api/cases/financials
 */
export interface JournalRepository {
  /** Newest first. Filter to entries with a line for the client / case. */
  list(filter?: EntryListFilter): Promise<JournalEntry[]>
  get(id: Id): Promise<JournalEntry>
  createDraft(input: JournalEntryInput): Promise<JournalEntry>
  updateDraft(id: Id, input: JournalEntryInput): Promise<JournalEntry>
  deleteDraft(id: Id): Promise<void>
  post(id: Id): Promise<JournalEntry>
  createAndPost(input: JournalEntryInput): Promise<JournalEntry>
  reverse(
    id: Id,
    input: ReverseEntryInput,
  ): Promise<{ reversal: JournalEntry; original: JournalEntry }>
  getLedger(accountId: Id, range: DateRangeFilter): Promise<Ledger>
  getTrialBalance(
    range: DateRangeFilter,
    options?: { includeGroups?: boolean },
  ): Promise<TrialBalance>
  /** Normal-side balance per account id (rolled up to groups). */
  getBalances(range?: DateRangeFilter): Promise<Record<Id, Fils>>
  /** Client receivables statement (كشف حساب) or trust ledger, by client or case. */
  getStatement(request: StatementRequest): Promise<Statement>
  /** Receivable + trust balance per client id. */
  getClientSummaries(): Promise<Record<Id, ClientSummary>>
  /** Fees, expenses, profit and trust usage per case id. */
  getCaseFinancials(): Promise<Record<Id, CaseFinancials>>
}
