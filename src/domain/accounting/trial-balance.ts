/** Trial balance (ميزان المراجعة) — opening, period movement, closing. */
import { addDaysISO, type DateRange } from '@/lib/dates'
import { fils, sumBy, ZERO, type Fils } from '@/lib/money'
import { EMPTY_TOTALS, netDebit, rollUpTotals, totalsByAccount } from './balances'
import { buildAccountTree, flattenTree } from './tree'
import type { Account, JournalEntry, SideTotals } from './types'

export interface TrialBalanceRow {
  account: Account
  depth: number
  /** Opening balance split by side (one of them is 0). */
  opening: SideTotals
  /** Movement within the period. */
  period: SideTotals
  /** Closing balance split by side. */
  closing: SideTotals
}

export interface TrialBalance {
  range: Partial<DateRange>
  rows: TrialBalanceRow[]
  totals: { opening: SideTotals; period: SideTotals; closing: SideTotals }
  isBalanced: boolean
}

function split(net: Fils): SideTotals {
  return net >= 0 ? { debit: net, credit: ZERO } : { debit: ZERO, credit: fils(-net) }
}

export interface TrialBalanceOptions {
  /** Include group rows (rolled-up). Totals always count postable accounts only. */
  includeGroups?: boolean
  /** Hide accounts with no opening and no movement. Default true. */
  hideZero?: boolean
}

export function buildTrialBalance(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  range: Partial<DateRange> = {},
  { includeGroups = false, hideZero = true }: TrialBalanceOptions = {},
): TrialBalance {
  const openingRaw = range.from
    ? totalsByAccount(entries, { range: { to: addDaysISO(range.from, -1) } })
    : new Map<string, SideTotals>()
  const periodRaw = totalsByAccount(entries, { range })
  const opening = rollUpTotals(accounts, openingRaw)
  const period = rollUpTotals(accounts, periodRaw)

  const rows: TrialBalanceRow[] = []
  for (const { account, depth } of flattenTree(buildAccountTree(accounts))) {
    if (account.isGroup && !includeGroups) continue
    const o = opening.get(account.id) ?? EMPTY_TOTALS
    const p = period.get(account.id) ?? EMPTY_TOTALS
    const openingNet = netDebit(o)
    const closingNet = fils(openingNet + p.debit - p.credit)
    if (hideZero && openingNet === 0 && p.debit === 0 && p.credit === 0) continue
    rows.push({ account, depth, opening: split(openingNet), period: p, closing: split(closingNet) })
  }

  const leaves = rows.filter((r) => !r.account.isGroup)
  const totals = {
    opening: {
      debit: sumBy(leaves, (r) => r.opening.debit),
      credit: sumBy(leaves, (r) => r.opening.credit),
    },
    period: {
      debit: sumBy(leaves, (r) => r.period.debit),
      credit: sumBy(leaves, (r) => r.period.credit),
    },
    closing: {
      debit: sumBy(leaves, (r) => r.closing.debit),
      credit: sumBy(leaves, (r) => r.closing.credit),
    },
  }
  const isBalanced =
    totals.opening.debit === totals.opening.credit &&
    totals.period.debit === totals.period.credit &&
    totals.closing.debit === totals.closing.credit
  return { range, rows, totals, isBalanced }
}
