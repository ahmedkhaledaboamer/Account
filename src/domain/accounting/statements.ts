/**
 * Financial statements and analytical reports, as pure functions over the
 * chart of accounts and posted journal entries:
 *
 * - قائمة الدخل (income statement) for a period
 * - المركز المالي (balance sheet) at a date — client trust money in its own section
 * - أعمار الديون (receivables aging) per client, FIFO by due date
 * - sub-ledger movements per client / partner (trust report, partner accounts)
 * - revenue vs expenses per period (dashboard chart)
 */
import { addDaysISO, daysBetween, isWithinRange, type DateRange } from '@/lib/dates'
import { L, type LocalizedText } from '@/lib/i18n-text'
import { fils, sumBy, ZERO, type Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'
import {
  EMPTY_TOTALS,
  rollUpTotals,
  signedBalance,
  totalsByAccount,
  type SubledgerKey,
} from './balances'
import { accountIdsUnderTag, buildAccountTree, flattenTree, indexAccounts } from './tree'
import type { Account, AccountType, JournalEntry, SideTotals } from './types'

// ---------------------------------------------------------------------------
// Shared section model
// ---------------------------------------------------------------------------

export interface StatementLine {
  /** Account id, or a synthetic key (e.g. "current-earnings"). */
  id: string
  accountId?: Id
  code?: string
  /** Account name (both languages) or a computed line's caption. */
  label: LocalizedText
  /** Indentation level inside its section (0 = top). */
  depth: number
  isGroup: boolean
  /** Balance on the section's normal side (positive = normal). */
  amount: Fils
}

export interface StatementSection {
  lines: StatementLine[]
  total: Fils
}

/**
 * Lines for every account of `type` (groups rolled up), excluding `exclude`
 * accounts from both the lines and the roll-ups. The type's root group is the
 * section header, so it is not repeated as a line.
 */
function sectionFor(
  accounts: readonly Account[],
  totals: ReadonlyMap<Id, SideTotals>,
  type: AccountType,
  { exclude, hideZero = true }: { exclude?: ReadonlySet<Id>; hideZero?: boolean } = {},
): StatementSection {
  const own = new Map(totals)
  for (const id of exclude ?? []) own.delete(id)
  const rolled = rollUpTotals(accounts, own)
  const lines: StatementLine[] = []
  let total = 0
  for (const { account, depth } of flattenTree(buildAccountTree(accounts))) {
    if (account.type !== type || exclude?.has(account.id)) continue
    const isRoot = account.parentId === null
    const amount = signedBalance(rolled.get(account.id) ?? EMPTY_TOTALS, type)
    if (!account.isGroup) total += amount
    if (isRoot && account.isGroup) continue
    if (hideZero && amount === 0) continue
    lines.push({
      id: account.id,
      accountId: account.id,
      code: account.code,
      label: L(account.name, account.nameEn || account.name),
      depth: Math.max(depth - 1, 0),
      isGroup: account.isGroup,
      amount,
    })
  }
  return { lines, total: fils(total) }
}

/** Revenue − expenses for posted entries in range (leaf accounts only). */
export function netIncome(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  range: Partial<DateRange> = {},
): Fils {
  const types = new Map(accounts.map((a) => [a.id, a.type]))
  let net = 0
  for (const [accountId, t] of totalsByAccount(entries, { range })) {
    const type = types.get(accountId)
    if (type === 'revenue') net += t.credit - t.debit
    else if (type === 'expense') net -= t.debit - t.credit
  }
  return fils(net)
}

// ---------------------------------------------------------------------------
// Income statement
// ---------------------------------------------------------------------------

export interface IncomeStatement {
  range: Partial<DateRange>
  revenue: StatementSection
  expenses: StatementSection
  netIncome: Fils
  /** Net income as % of revenue (null when there is no revenue). */
  marginPercent: number | null
}

export function buildIncomeStatement(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  range: Partial<DateRange> = {},
): IncomeStatement {
  const totals = totalsByAccount(entries, { range })
  const revenue = sectionFor(accounts, totals, 'revenue')
  const expenses = sectionFor(accounts, totals, 'expense')
  const net = fils(revenue.total - expenses.total)
  return {
    range,
    revenue,
    expenses,
    netIncome: net,
    marginPercent: revenue.total > 0 ? (net / revenue.total) * 100 : null,
  }
}

// ---------------------------------------------------------------------------
// Balance sheet
// ---------------------------------------------------------------------------

export interface BalanceSheet {
  asOf: ISODate
  /** Firm assets — client trust money excluded. */
  assets: StatementSection
  /** Firm liabilities — client trust money excluded. */
  liabilities: StatementSection
  /** Equity accounts plus unclosed earnings (synthetic lines). */
  equity: StatementSection
  /** Client money: held in the trust bank (asset) and owed back (liability). */
  trust: { assets: StatementSection; liabilities: StatementSection; difference: Fils }
  /** Profit of earlier fiscal years not yet closed to equity. */
  retainedEarnings: Fils
  /** Profit from the start of the current fiscal year to `asOf`. */
  currentEarnings: Fils
  totalAssets: Fils
  totalLiabilitiesAndEquity: Fils
  isBalanced: boolean
}

export function buildBalanceSheet(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  { asOf, fiscalYearStart }: { asOf: ISODate; fiscalYearStart: ISODate },
): BalanceSheet {
  const totals = totalsByAccount(entries, { range: { to: asOf } })
  const trustAssetIds = accountIdsUnderTag(accounts, 'trust_bank')
  const trustLiabilityIds = accountIdsUnderTag(accounts, 'trust_liability')
  const trustIds = new Set([...trustAssetIds, ...trustLiabilityIds])
  /** Exclusion set that keeps only `keep` accounts in a section. */
  const allExcept = (keep: ReadonlySet<Id>) =>
    new Set(accounts.filter((a) => !keep.has(a.id)).map((a) => a.id))

  const assets = sectionFor(accounts, totals, 'asset', { exclude: trustIds })
  const liabilities = sectionFor(accounts, totals, 'liability', { exclude: trustIds })
  const trustAssets = sectionFor(accounts, totals, 'asset', { exclude: allExcept(trustAssetIds) })
  const trustLiabilities = sectionFor(accounts, totals, 'liability', {
    exclude: allExcept(trustLiabilityIds),
  })

  const fyStart = fiscalYearStart <= asOf ? fiscalYearStart : asOf
  const retainedEarnings = netIncome(accounts, entries, { to: addDaysISO(fyStart, -1) })
  const currentEarnings = netIncome(accounts, entries, { from: fyStart, to: asOf })
  const equityAccounts = sectionFor(accounts, totals, 'equity')
  const earningsLines: StatementLine[] = [
    ...(retainedEarnings !== 0
      ? [
          {
            id: 'retained-earnings',
            label: L('أرباح مرحّلة (لم تُقفل)', 'Retained earnings (not yet closed)'),
            depth: 0,
            isGroup: false,
            amount: retainedEarnings,
          },
        ]
      : []),
    {
      id: 'current-earnings',
      label: L('صافي ربح السنة المالية الحالية', 'Net profit for the current fiscal year'),
      depth: 0,
      isGroup: false,
      amount: currentEarnings,
    },
  ]
  const equity: StatementSection = {
    lines: [...equityAccounts.lines, ...earningsLines],
    total: fils(equityAccounts.total + retainedEarnings + currentEarnings),
  }

  const totalAssets = fils(assets.total + trustAssets.total)
  const totalLiabilitiesAndEquity = fils(liabilities.total + trustLiabilities.total + equity.total)
  return {
    asOf,
    assets,
    liabilities,
    equity,
    trust: {
      assets: trustAssets,
      liabilities: trustLiabilities,
      difference: fils(trustAssets.total - trustLiabilities.total),
    },
    retainedEarnings,
    currentEarnings,
    totalAssets,
    totalLiabilitiesAndEquity,
    isBalanced: totalAssets === totalLiabilitiesAndEquity,
  }
}

// ---------------------------------------------------------------------------
// Receivables aging
// ---------------------------------------------------------------------------

export const AGING_BUCKETS = ['current', 'd1_30', 'd31_60', 'd61_90', 'd90_plus'] as const
export type AgingBucket = (typeof AGING_BUCKETS)[number]

export function agingBucketFor(daysOverdue: number): AgingBucket {
  if (daysOverdue <= 0) return 'current'
  if (daysOverdue <= 30) return 'd1_30'
  if (daysOverdue <= 60) return 'd31_60'
  if (daysOverdue <= 90) return 'd61_90'
  return 'd90_plus'
}

export interface AgingRow {
  clientId: Id
  buckets: Record<AgingBucket, Fils>
  /** Payments on account not yet matched to any charge (advance). */
  unapplied: Fils
  /** Net receivable = Σ buckets − unapplied (equals the client's ledger balance). */
  balance: Fils
  oldestDueDate?: ISODate
}

export interface AgingReport {
  asOf: ISODate
  rows: AgingRow[]
  totals: Record<AgingBucket, Fils> & { unapplied: Fils; balance: Fils }
}

const emptyBuckets = (): Record<AgingBucket, Fils> => ({
  current: ZERO,
  d1_30: ZERO,
  d31_60: ZERO,
  d61_90: ZERO,
  d90_plus: ZERO,
})

/** Entries cancelled by a reversal on or before `asOf` (both sides drop out). */
function reversedPairs(entries: readonly JournalEntry[], asOf: ISODate): Set<Id> {
  const byId = new Map(entries.map((e) => [e.id, e]))
  const out = new Set<Id>()
  for (const e of entries) {
    if (e.status !== 'posted' || !e.reversedById) continue
    const reversal = byId.get(e.reversedById)
    if (reversal?.status === 'posted' && reversal.date <= asOf) {
      out.add(e.id)
      out.add(reversal.id)
    }
  }
  return out
}

/**
 * Ages each client's receivable balance at `asOf`. Charges (debits) are due
 * on `dueDateOf(entry)` — the invoice due date — or on the entry date; credits
 * settle the oldest charges first (FIFO). The row total always equals the
 * client's ledger balance, so the report reconciles with the trial balance.
 */
export function ageReceivables(
  entries: readonly JournalEntry[],
  {
    accountIds,
    asOf,
    dueDateOf,
  }: {
    accountIds: ReadonlySet<Id>
    asOf: ISODate
    dueDateOf?: (entry: JournalEntry) => ISODate | undefined
  },
): AgingReport {
  const skip = reversedPairs(entries, asOf)
  const charges = new Map<Id, { due: ISODate; date: ISODate; amount: number }[]>()
  const credits = new Map<Id, number>()

  for (const entry of entries) {
    if (entry.status !== 'posted' || entry.date > asOf || skip.has(entry.id)) continue
    for (const line of entry.lines) {
      if (!line.clientId || !accountIds.has(line.accountId)) continue
      if (line.debit > 0) {
        const due = dueDateOf?.(entry) ?? entry.date
        const list = charges.get(line.clientId) ?? []
        list.push({ due, date: entry.date, amount: line.debit })
        charges.set(line.clientId, list)
      }
      if (line.credit > 0)
        credits.set(line.clientId, (credits.get(line.clientId) ?? 0) + line.credit)
    }
  }

  const rows: AgingRow[] = []
  for (const clientId of new Set([...charges.keys(), ...credits.keys()])) {
    const items = (charges.get(clientId) ?? []).sort(
      (a, b) => a.due.localeCompare(b.due) || a.date.localeCompare(b.date),
    )
    let credit = credits.get(clientId) ?? 0
    const buckets = emptyBuckets()
    let oldestDueDate: ISODate | undefined
    for (const item of items) {
      const applied = Math.min(credit, item.amount)
      credit -= applied
      const open = item.amount - applied
      if (open <= 0) continue
      const bucket = agingBucketFor(daysBetween(item.due, asOf))
      buckets[bucket] = fils(buckets[bucket] + open)
      oldestDueDate ??= item.due
    }
    const unapplied = fils(credit)
    const balance = fils(sumBy(AGING_BUCKETS, (b) => buckets[b]) - unapplied)
    if (balance === 0 && unapplied === 0) continue
    rows.push({
      clientId,
      buckets,
      unapplied,
      balance,
      ...(oldestDueDate ? { oldestDueDate } : {}),
    })
  }
  rows.sort((a, b) => b.balance - a.balance)

  const totals = { ...emptyBuckets(), unapplied: ZERO, balance: ZERO }
  for (const row of rows) {
    for (const b of AGING_BUCKETS) totals[b] = fils(totals[b] + row.buckets[b])
    totals.unapplied = fils(totals.unapplied + row.unapplied)
    totals.balance = fils(totals.balance + row.balance)
  }
  return { asOf, rows, totals }
}

// ---------------------------------------------------------------------------
// Sub-ledger movements (trust report, partner current accounts)
// ---------------------------------------------------------------------------

export interface SubledgerMovement {
  id: Id
  opening: Fils
  /** Movements on the normal side (e.g. trust deposits). */
  increase: Fils
  /** Movements against the normal side (e.g. trust spent / refunded). */
  decrease: Fils
  closing: Fils
}

/**
 * Opening / in / out / closing per dimension value (client, partner…) on the
 * given control accounts, for a period. Values with no activity are omitted.
 */
export function subledgerMovements(
  entries: readonly JournalEntry[],
  {
    accountIds,
    key,
    normalSide,
    range = {},
  }: {
    accountIds: ReadonlySet<Id>
    key: SubledgerKey
    normalSide: 'debit' | 'credit'
    range?: Partial<DateRange>
  },
): Map<Id, SubledgerMovement> {
  const acc = new Map<Id, { opening: number; increase: number; decrease: number }>()
  for (const entry of entries) {
    if (entry.status !== 'posted') continue
    if (range.to && entry.date > range.to) continue
    const before = !!range.from && entry.date < range.from
    for (const line of entry.lines) {
      const id = line[key]
      if (!id || !accountIds.has(line.accountId)) continue
      const row = acc.get(id) ?? { opening: 0, increase: 0, decrease: 0 }
      const up = normalSide === 'debit' ? line.debit : line.credit
      const down = normalSide === 'debit' ? line.credit : line.debit
      if (before) row.opening += up - down
      else {
        row.increase += up
        row.decrease += down
      }
      acc.set(id, row)
    }
  }
  const out = new Map<Id, SubledgerMovement>()
  for (const [id, r] of acc) {
    if (r.opening === 0 && r.increase === 0 && r.decrease === 0) continue
    out.set(id, {
      id,
      opening: fils(r.opening),
      increase: fils(r.increase),
      decrease: fils(r.decrease),
      closing: fils(r.opening + r.increase - r.decrease),
    })
  }
  return out
}

// ---------------------------------------------------------------------------
// Revenue vs expenses per period
// ---------------------------------------------------------------------------

export interface PeriodPerformance extends DateRange {
  revenue: Fils
  expenses: Fils
  net: Fils
}

export function performanceByPeriod(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  periods: readonly DateRange[],
): PeriodPerformance[] {
  const byId = indexAccounts(accounts)
  const out = periods.map((p) => ({ ...p, revenue: 0, expenses: 0 }))
  for (const entry of entries) {
    if (entry.status !== 'posted') continue
    const slot = out.find((p) => isWithinRange(entry.date, p))
    if (!slot) continue
    for (const line of entry.lines) {
      const type = byId.get(line.accountId)?.type
      if (type === 'revenue') slot.revenue += line.credit - line.debit
      else if (type === 'expense') slot.expenses += line.debit - line.credit
    }
  }
  return out.map((p) => ({
    from: p.from,
    to: p.to,
    revenue: fils(p.revenue),
    expenses: fils(p.expenses),
    net: fils(p.revenue - p.expenses),
  }))
}

// ---------------------------------------------------------------------------
// Positions at period ends (trend lines)
// ---------------------------------------------------------------------------

export interface PeriodPosition {
  /** Balances as of the end of this day. */
  asOf: ISODate
  /** The firm's cash + bank. Client trust money is never part of it. */
  liquid: Fils
  /** Fees owed by clients. */
  receivables: Fils
  /** Client trust funds held (owed back to the clients). */
  trust: Fils
}

/**
 * Closing balances of the firm's cash + bank, receivables and client trust at each
 * date in `ends` (output in the same order), in one pass over the posted entries.
 */
export function positionsAt(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  ends: readonly ISODate[],
): PeriodPosition[] {
  const liquid = new Set([
    ...accountIdsUnderTag(accounts, 'cash'),
    ...accountIdsUnderTag(accounts, 'bank'),
  ])
  const receivables = accountIdsUnderTag(accounts, 'receivables')
  const trust = accountIdsUnderTag(accounts, 'trust_liability')
  const sorted = [...new Set(ends)].sort()
  const deltas = sorted.map(() => ({ liquid: 0, receivables: 0, trust: 0 }))
  for (const entry of entries) {
    if (entry.status !== 'posted') continue
    const delta = deltas[sorted.findIndex((end) => entry.date <= end)]
    if (!delta) continue // after the last date
    for (const l of entry.lines) {
      const debit = l.debit - l.credit
      if (liquid.has(l.accountId)) delta.liquid += debit
      if (receivables.has(l.accountId)) delta.receivables += debit
      if (trust.has(l.accountId)) delta.trust -= debit // liability: credit-normal
    }
  }
  const running = { liquid: 0, receivables: 0, trust: 0 }
  const byDate = new Map<ISODate, PeriodPosition>()
  sorted.forEach((asOf, i) => {
    const delta = deltas[i]
    if (delta) {
      running.liquid += delta.liquid
      running.receivables += delta.receivables
      running.trust += delta.trust
    }
    byDate.set(asOf, {
      asOf,
      liquid: fils(running.liquid),
      receivables: fils(running.receivables),
      trust: fils(running.trust),
    })
  })
  return ends.flatMap((end) => byDate.get(end) ?? [])
}
