import {
  AccountingError,
  accountBalances,
  accountIdsUnderTag,
  assertEditable,
  buildLedger,
  buildStatement,
  buildTrialBalance,
  caseFinancials,
  clientSummaries,
  entriesFor,
  issue,
  type JournalEntry,
} from '@/domain/accounting'
import { nowISO } from '@/lib/dates'
import { createId } from '@/lib/utils'
import { NotFoundError, postInDb, read, reverseInDb, simulate, write, type DbState } from '@/mocks'

/** Entries owned by a document can only be reversed by cancelling that document. */
const DOCUMENT_SOURCES = new Set<JournalEntry['source']['type']>(['invoice', 'receipt', 'payment'])
import type { Id } from '@/types'
import type { JournalEntryInput } from '../types'
import type { JournalRepository } from './journal-repository'
import { L } from '@/lib/i18n'

function toLines(input: JournalEntryInput): JournalEntry['lines'] {
  return input.lines.map((l) => ({
    id: createId('jl'),
    accountId: l.accountId,
    debit: l.debit,
    credit: l.credit,
    ...(l.memo?.trim() ? { memo: l.memo.trim() } : {}),
    ...(l.clientId ? { clientId: l.clientId } : {}),
    ...(l.caseId ? { caseId: l.caseId } : {}),
    ...(l.partnerId ? { partnerId: l.partnerId } : {}),
  }))
}

function findEntry(db: DbState, id: Id): JournalEntry {
  const entry = db.journalEntries.find((e) => e.id === id)
  if (!entry) throw new NotFoundError(L('القيد', 'Journal entry'))
  return entry
}

function newDraft(input: JournalEntryInput): JournalEntry {
  const now = nowISO()
  return {
    id: createId('je'),
    number: null,
    date: input.date,
    memo: input.memo.trim(),
    ...(input.reference?.trim() ? { reference: input.reference.trim() } : {}),
    status: 'draft',
    source: { type: 'manual' },
    lines: toLines(input),
    createdAt: now,
    updatedAt: now,
  }
}

const byNewest = (a: JournalEntry, b: JournalEntry) =>
  b.date.localeCompare(a.date) ||
  (b.number ?? '￿').localeCompare(a.number ?? '￿') ||
  b.createdAt.localeCompare(a.createdAt)

export function createMockJournalRepository(): JournalRepository {
  return {
    list: (filter = {}) =>
      simulate(() =>
        read((db) => {
          let list = db.journalEntries
          if (filter.clientId) list = entriesFor(list, 'clientId', filter.clientId)
          if (filter.caseId) list = entriesFor(list, 'caseId', filter.caseId)
          return list.slice().sort(byNewest)
        }),
      ),

    get: (id) => simulate(() => read((db) => findEntry(db, id))),

    createDraft: (input) =>
      simulate(() =>
        write((db) => {
          const entry = newDraft(input)
          db.journalEntries.push(entry)
          return entry
        }),
      ),

    updateDraft: (id, input) =>
      simulate(() =>
        write((db) => {
          const entry = findEntry(db, id)
          assertEditable(entry)
          Object.assign(entry, {
            date: input.date,
            memo: input.memo.trim(),
            reference: input.reference?.trim() || undefined,
            lines: toLines(input),
            updatedAt: nowISO(),
          })
          if (!entry.reference) delete entry.reference
          return entry
        }),
      ),

    deleteDraft: (id) =>
      simulate(() =>
        write((db) => {
          assertEditable(findEntry(db, id))
          db.journalEntries = db.journalEntries.filter((e) => e.id !== id)
        }),
      ),

    post: (id) =>
      simulate(() =>
        write((db) => {
          const index = db.journalEntries.findIndex((e) => e.id === id)
          const entry = db.journalEntries[index]
          if (!entry) throw new NotFoundError(L('القيد', 'Journal entry'))
          const posted = postInDb(db, entry)
          db.journalEntries[index] = posted
          return posted
        }),
      ),

    createAndPost: (input) =>
      simulate(() =>
        write((db) => {
          const posted = postInDb(db, newDraft(input))
          db.journalEntries.push(posted)
          return posted
        }),
      ),

    reverse: (id, input) =>
      simulate(() =>
        write((db) => {
          const entry = findEntry(db, id)
          if (DOCUMENT_SOURCES.has(entry.source.type))
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L(
                  `هذا القيد ناتج عن مستند (${entry.source.number ?? ''}) — ألغِ المستند نفسه ليُعكس قيده تلقائيًا`,
                  `This entry was created by a document (${entry.source.number ?? ''}) — cancel the document itself and its entry will be reversed automatically`,
                ),
              ),
            ])
          return reverseInDb(db, id, input)
        }),
      ),

    getLedger: (accountId, range) =>
      simulate(() =>
        read((db) => {
          const account = db.accounts.find((a) => a.id === accountId)
          if (!account) throw new NotFoundError(L('الحساب', 'Account'))
          return buildLedger(account, db.accounts, db.journalEntries, range)
        }),
      ),

    getTrialBalance: (range, options) =>
      simulate(() =>
        read((db) => buildTrialBalance(db.accounts, db.journalEntries, range, options)),
      ),

    getBalances: (range) =>
      simulate(() =>
        read((db) =>
          Object.fromEntries(
            accountBalances(db.accounts, db.journalEntries, range ? { range } : {}),
          ),
        ),
      ),

    getStatement: ({ kind, clientId, caseId, range = {} }) =>
      simulate(() =>
        read((db) => {
          const key = caseId ? 'caseId' : 'clientId'
          const id = caseId ?? clientId
          if (!id) throw new NotFoundError(L('الموكل', 'Client'))
          return buildStatement(db.journalEntries, {
            accountIds: accountIdsUnderTag(
              db.accounts,
              kind === 'trust' ? 'trust_liability' : 'receivables',
            ),
            normalSide: kind === 'trust' ? 'credit' : 'debit',
            key,
            id,
            range,
          })
        }),
      ),

    getClientSummaries: () =>
      simulate(() =>
        read((db) => Object.fromEntries(clientSummaries(db.accounts, db.journalEntries))),
      ),

    getCaseFinancials: () =>
      simulate(() =>
        read((db) => Object.fromEntries(caseFinancials(db.accounts, db.journalEntries))),
      ),
  }
}
