/**
 * Server-side posting rules shared by every mock repository that creates
 * journal entries (manual journal, trust transactions, and later invoices,
 * receipts and payment vouchers). A real backend would do the same in one
 * database transaction.
 */
import {
  AccountingError,
  indexAccounts,
  issue,
  postEntry,
  postedEntries,
  reverseEntry,
  trustOverdraftIssues,
  type AccountingIssue,
  type JournalEntry,
} from '@/domain/accounting'
import { yearOf } from '@/lib/dates'
import { createId as newId } from '@/lib/utils'
import type { Id } from '@/types'
import { reserveNumber, type DbState } from './db'
import { getLang, L, pickName } from '@/lib/i18n'

const nowISO = () => new Date().toISOString()

export function clientName(db: DbState, id: Id): string {
  const client = db.clients.find((c) => c.id === id)
  return client ? pickName(client, getLang()) : id
}

/** Lines may only reference clients/cases that exist, and a case must belong to the line's client. */
export function assertDimensions(db: DbState, lines: JournalEntry['lines']): void {
  const issues: AccountingIssue[] = []
  for (const [index, line] of lines.entries()) {
    if (line.clientId && !db.clients.some((c) => c.id === line.clientId))
      issues.push(
        issue(
          'DIMENSION_NOT_FOUND',
          L(`الموكل في السطر ${index + 1} غير موجود`, `Client on line ${index + 1} not found`),
          index,
        ),
      )
    if (line.caseId) {
      const found = db.cases.find((k) => k.id === line.caseId)
      if (!found)
        issues.push(
          issue(
            'DIMENSION_NOT_FOUND',
            L(`القضية في السطر ${index + 1} غير موجودة`, `Case on line ${index + 1} not found`),
            index,
          ),
        )
      else if (line.clientId && found.clientId !== line.clientId)
        issues.push(
          issue(
            'DIMENSION_NOT_FOUND',
            L(
              `القضية في السطر ${index + 1} لا تخص الموكل المختار`,
              `The case on line ${index + 1} doesn't belong to the selected client`,
            ),
            index,
          ),
        )
    }
  }
  if (issues.length) throw new AccountingError(issues)
}

/**
 * Validate (double entry, trust rule, dimensions) and post a draft inside a
 * `write`. The JE number is reserved only after validation succeeds, so failed
 * posts never burn sequence numbers.
 */
export function postInDb(db: DbState, draft: JournalEntry): JournalEntry {
  assertDimensions(db, draft.lines)
  const trust = trustOverdraftIssues(
    draft.lines,
    db.accounts,
    postedEntries(db.journalEntries),
    (id) => clientName(db, id),
  )
  if (trust.length) throw new AccountingError(trust)
  const posted = postEntry(draft, {
    number: 'pending',
    now: nowISO(),
    accounts: indexAccounts(db.accounts),
  })
  return { ...posted, number: reserveNumber(db, 'journal', yearOf(draft.date)) }
}

/** Build, validate and post a system-generated entry (documents, trust). */
export function postGenerated(
  db: DbState,
  input: {
    date: string
    memo: string
    reference?: string
    source: JournalEntry['source']
    lines: Omit<JournalEntry['lines'][number], 'id'>[]
  },
): JournalEntry {
  const now = nowISO()
  const draft: JournalEntry = {
    id: newId('je'),
    number: null,
    date: input.date,
    memo: input.memo,
    ...(input.reference ? { reference: input.reference } : {}),
    status: 'draft',
    source: input.source,
    lines: input.lines.map((l) => ({ ...l, id: newId('jl') })),
    createdAt: now,
    updatedAt: now,
  }
  const posted = postInDb(db, draft)
  db.journalEntries.push(posted)
  return posted
}

/**
 * Post the reversal of an entry (corrections are never edits). Reversing a
 * trust deposit must not overdraw the client's trust balance.
 */
export function reverseInDb(
  db: DbState,
  entryId: Id,
  input: { date: string; memo?: string },
): { reversal: JournalEntry; original: JournalEntry } {
  const index = db.journalEntries.findIndex((e) => e.id === entryId)
  const entry = db.journalEntries[index]
  if (!entry)
    throw new AccountingError([
      issue('DIMENSION_NOT_FOUND', L('القيد غير موجود', 'Entry not found')),
    ])
  const swapped = entry.lines.map((l) => ({ ...l, debit: l.credit, credit: l.debit }))
  const trust = trustOverdraftIssues(swapped, db.accounts, postedEntries(db.journalEntries), (id) =>
    clientName(db, id),
  )
  if (trust.length) throw new AccountingError(trust)
  const result = reverseEntry(entry, {
    id: newId('je'),
    number: 'pending',
    date: input.date,
    ...(input.memo ? { memo: input.memo } : {}),
    now: nowISO(),
    newLineId: () => newId('jl'),
    lang: getLang(),
  })
  result.reversal.number = reserveNumber(db, 'journal', yearOf(input.date))
  db.journalEntries[index] = result.original
  db.journalEntries.push(result.reversal)
  return result
}
