/** Account ledger (دفتر الأستاذ) with opening and running balance. */
import { addDaysISO, type DateRange } from '@/lib/dates'
import { fils, sumBy, type Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'
import { signedBalance, totalsByAccount } from './balances'
import { descendantIds } from './tree'
import type { Account, EntrySource, JournalEntry, SideTotals } from './types'

export interface LedgerRow {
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
  /** Running balance on the account's normal side after this line. */
  balance: Fils
  clientId?: Id
  caseId?: Id
  partnerId?: Id
}

export interface Ledger {
  account: Account
  range: Partial<DateRange>
  opening: Fils
  rows: LedgerRow[]
  totals: SideTotals
  closing: Fils
}

/**
 * Ledger for an account. For a group account, lines of all its sub-accounts are
 * included. Lines are ordered by date, then entry number, then line order.
 */
export function buildLedger(
  account: Account,
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  range: Partial<DateRange> = {},
): Ledger {
  const ids = new Set([account.id, ...descendantIds(accounts, account.id)])
  const inScope = (accountId: Id) => ids.has(accountId)

  // Opening = everything posted strictly before `from`.
  let opening = fils(0)
  if (range.from) {
    const before = totalsByAccount(entries, {
      range: { to: addDaysISO(range.from, -1) },
      lineFilter: (line) => inScope(line.accountId),
    })
    let totals: SideTotals = { debit: fils(0), credit: fils(0) }
    for (const t of before.values())
      totals = { debit: fils(totals.debit + t.debit), credit: fils(totals.credit + t.credit) }
    opening = signedBalance(totals, account.type)
  }

  const sorted = entries
    .filter((e) => e.status === 'posted')
    .filter((e) => (!range.from || e.date >= range.from) && (!range.to || e.date <= range.to))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || (a.number ?? '').localeCompare(b.number ?? ''))

  const debitNormal = account.type === 'asset' || account.type === 'expense'
  let running = opening
  const rows: LedgerRow[] = []
  for (const entry of sorted) {
    for (const line of entry.lines) {
      if (!inScope(line.accountId)) continue
      running = fils(running + (debitNormal ? line.debit - line.credit : line.credit - line.debit))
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
        balance: running,
        ...(line.clientId ? { clientId: line.clientId } : {}),
        ...(line.caseId ? { caseId: line.caseId } : {}),
        ...(line.partnerId ? { partnerId: line.partnerId } : {}),
      })
    }
  }

  return {
    account,
    range,
    opening,
    rows,
    totals: { debit: sumBy(rows, (r) => r.debit), credit: sumBy(rows, (r) => r.credit) },
    closing: running,
  }
}
