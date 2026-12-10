/**
 * Sub-ledger statements: the movement of one client / case / partner on a set
 * of control accounts, with opening and running balance. This is the engine
 * behind "كشف حساب عميل" (receivables) and the per-client trust ledger.
 */
import { isWithinRange, type DateRange } from '@/lib/dates'
import { fils, sumBy, type Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'
import type { SubledgerKey } from './balances'
import type { EntrySource, JournalEntry } from './types'

export interface StatementRow {
  entryId: Id
  lineId: Id
  entryNumber: string | null
  date: ISODate
  memo: string
  lineMemo?: string
  accountId: Id
  source: EntrySource
  debit: Fils
  credit: Fils
  /** Running balance on the statement's normal side after this line. */
  balance: Fils
  clientId?: Id
  caseId?: Id
}

export interface Statement {
  range: Partial<DateRange>
  opening: Fils
  rows: StatementRow[]
  totals: { debit: Fils; credit: Fils }
  closing: Fils
}

export interface StatementQuery {
  accountIds: ReadonlySet<Id>
  /** 'debit' for asset-like control accounts (receivables), 'credit' for liabilities (trust). */
  normalSide: 'debit' | 'credit'
  key: SubledgerKey
  id: Id
  range?: Partial<DateRange>
}

const byDateThenNumber = (a: JournalEntry, b: JournalEntry) =>
  a.date.localeCompare(b.date) || (a.number ?? '').localeCompare(b.number ?? '')

export function buildStatement(
  entries: readonly JournalEntry[],
  { accountIds, normalSide, key, id, range = {} }: StatementQuery,
): Statement {
  const signed = (debit: number, credit: number) =>
    normalSide === 'debit' ? debit - credit : credit - debit
  const matches = (line: JournalEntry['lines'][number]) =>
    line[key] === id && accountIds.has(line.accountId)

  let opening = 0
  let running = 0
  const rows: StatementRow[] = []
  const posted = entries.filter((e) => e.status === 'posted').sort(byDateThenNumber)

  for (const entry of posted) {
    const before = range.from !== undefined && entry.date < range.from
    if (!before && !isWithinRange(entry.date, range)) continue
    for (const line of entry.lines) {
      if (!matches(line)) continue
      if (before) {
        opening += signed(line.debit, line.credit)
        continue
      }
      if (rows.length === 0) running = opening
      running += signed(line.debit, line.credit)
      rows.push({
        entryId: entry.id,
        lineId: line.id,
        entryNumber: entry.number,
        date: entry.date,
        memo: entry.memo,
        ...(line.memo ? { lineMemo: line.memo } : {}),
        accountId: line.accountId,
        source: entry.source,
        debit: line.debit,
        credit: line.credit,
        balance: fils(running),
        ...(line.clientId ? { clientId: line.clientId } : {}),
        ...(line.caseId ? { caseId: line.caseId } : {}),
      })
    }
  }

  return {
    range,
    opening: fils(opening),
    rows,
    totals: { debit: sumBy(rows, (r) => r.debit), credit: sumBy(rows, (r) => r.credit) },
    closing: fils(rows.length ? running : opening),
  }
}

/** Posted entries with at least one line for the given client / case / partner. */
export function entriesFor(
  entries: readonly JournalEntry[],
  key: SubledgerKey,
  id: Id,
): JournalEntry[] {
  return entries.filter((e) => e.lines.some((l) => l[key] === id))
}
