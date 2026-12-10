/** Pure derivations behind the dashboard cards (unit-tested; no React). */
import type { Account, JournalEntry, SystemAccountTag } from '@/domain/accounting'
import type { InvoiceSummary } from '@/features/invoices'
import { daysBetween } from '@/lib/dates'
import { fils, sumBy, type Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'

export { niceTicks } from '@/lib/chart-scale'

/** Σ balances of the accounts carrying `tag`. Group balances are already rolled up. */
export function tagBalance(
  accounts: readonly Account[],
  balances: ReadonlyMap<Id, Fils>,
  tag: SystemAccountTag,
): Fils {
  return fils(
    sumBy(
      accounts.filter((a) => a.tag === tag),
      (a) => balances.get(a.id) ?? fils(0),
    ),
  )
}

/** The firm's own money. Client trust money is deliberately NOT part of it. */
export interface FirmPosition {
  cash: Fils
  bank: Fils
  /** cash + bank */
  liquid: Fils
  receivables: Fils
}

export function firmPosition(
  accounts: readonly Account[],
  balances: ReadonlyMap<Id, Fils>,
): FirmPosition {
  const cash = tagBalance(accounts, balances, 'cash')
  const bank = tagBalance(accounts, balances, 'bank')
  return {
    cash,
    bank,
    liquid: fils(cash + bank),
    receivables: tagBalance(accounts, balances, 'receivables'),
  }
}

export interface OverdueItem {
  invoice: InvoiceSummary
  daysOverdue: number
}

export interface OverdueSummary {
  count: number
  balance: Fils
  /** Most overdue first. */
  items: OverdueItem[]
}

export function overdueSummary(
  invoices: readonly InvoiceSummary[],
  today: ISODate,
): OverdueSummary {
  const items = invoices
    .filter((invoice) => invoice.displayStatus === 'overdue')
    .map((invoice) => ({ invoice, daysOverdue: Math.max(0, daysBetween(invoice.dueDate, today)) }))
    .sort((a, b) => b.daysOverdue - a.daysOverdue || b.invoice.balance - a.invoice.balance)
  return { count: items.length, balance: fils(sumBy(items, (i) => i.invoice.balance)), items }
}

/** Posted entries, newest first (by date, then by posting time). */
export function recentEntries(entries: readonly JournalEntry[], limit: number): JournalEntry[] {
  return entries
    .filter((e) => e.status === 'posted')
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.postedAt ?? b.createdAt).localeCompare(a.postedAt ?? a.createdAt) ||
        (b.number ?? '').localeCompare(a.number ?? ''),
    )
    .slice(0, limit)
}

/** Total debits of an entry = the amount it moved. */
export function entryAmount(entry: Pick<JournalEntry, 'lines'>): Fils {
  return fils(sumBy(entry.lines, (l) => l.debit))
}
