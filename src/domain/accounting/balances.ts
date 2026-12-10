/** Balances from posted journal entries. */
import { isWithinRange, type DateRange } from '@/lib/dates'
import { add, fils, ZERO, type Fils } from '@/lib/money'
import type { Id } from '@/types'
import { descendantIds } from './tree'
import {
  NORMAL_SIDE,
  type Account,
  type AccountType,
  type JournalEntry,
  type JournalLine,
  type SideTotals,
} from './types'

export const EMPTY_TOTALS: SideTotals = Object.freeze({ debit: ZERO, credit: ZERO })

/** Only posted entries affect the books (drafts never do). */
export function postedEntries(entries: readonly JournalEntry[]): JournalEntry[] {
  return entries.filter((e) => e.status === 'posted')
}

export function addTotals(a: SideTotals, b: SideTotals): SideTotals {
  return { debit: add(a.debit, b.debit), credit: add(a.credit, b.credit) }
}

/** Balance as a signed amount on the account's normal side (positive = normal). */
export function signedBalance(totals: SideTotals, type: AccountType): Fils {
  return NORMAL_SIDE[type] === 'debit'
    ? fils(totals.debit - totals.credit)
    : fils(totals.credit - totals.debit)
}

/** Net debit-positive balance (debit − credit), independent of account type. */
export function netDebit(totals: SideTotals): Fils {
  return fils(totals.debit - totals.credit)
}

export interface BalanceQuery {
  range?: Partial<DateRange>
  /** Optional extra line filter (e.g. by client). */
  lineFilter?: (line: JournalLine, entry: JournalEntry) => boolean
}

/** Debit/credit totals per account id (posted entries in range). */
export function totalsByAccount(
  entries: readonly JournalEntry[],
  query: BalanceQuery = {},
): Map<Id, SideTotals> {
  const out = new Map<Id, SideTotals>()
  for (const entry of entries) {
    if (entry.status !== 'posted') continue
    if (query.range && !isWithinRange(entry.date, query.range)) continue
    for (const line of entry.lines) {
      if (query.lineFilter && !query.lineFilter(line, entry)) continue
      out.set(line.accountId, addTotals(out.get(line.accountId) ?? EMPTY_TOTALS, line))
    }
  }
  return out
}

/** Add each account's totals to all of its ancestors so group accounts show sums. */
export function rollUpTotals(
  accounts: readonly Account[],
  totals: ReadonlyMap<Id, SideTotals>,
): Map<Id, SideTotals> {
  const out = new Map<Id, SideTotals>()
  for (const account of accounts) {
    const own = totals.get(account.id) ?? EMPTY_TOTALS
    let sumTotals = own
    for (const d of descendantIds(accounts, account.id))
      sumTotals = addTotals(sumTotals, totals.get(d) ?? EMPTY_TOTALS)
    out.set(account.id, sumTotals)
  }
  return out
}

/** Signed (normal-side) balance per account, rolled up to groups. */
export function accountBalances(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  query: BalanceQuery = {},
): Map<Id, Fils> {
  const rolled = rollUpTotals(accounts, totalsByAccount(entries, query))
  return new Map(
    accounts.map((a) => [a.id, signedBalance(rolled.get(a.id) ?? EMPTY_TOTALS, a.type)]),
  )
}

export type SubledgerKey = 'clientId' | 'caseId' | 'partnerId'

/**
 * Totals per dimension value (client / case / partner) for lines on the given
 * accounts. E.g. trust balance per client = credit − debit on the trust liability.
 */
export function subledgerTotals(
  entries: readonly JournalEntry[],
  accountIds: ReadonlySet<Id>,
  key: SubledgerKey,
  range?: Partial<DateRange>,
): Map<Id, SideTotals> {
  const out = new Map<Id, SideTotals>()
  for (const entry of entries) {
    if (entry.status !== 'posted') continue
    if (range && !isWithinRange(entry.date, range)) continue
    for (const line of entry.lines) {
      const dim = line[key]
      if (!dim || !accountIds.has(line.accountId)) continue
      out.set(dim, addTotals(out.get(dim) ?? EMPTY_TOTALS, line))
    }
  }
  return out
}
