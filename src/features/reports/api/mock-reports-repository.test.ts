import { beforeEach, describe, expect, it } from 'vitest'
import { accountBalances } from '@/domain/accounting'
import { fromDirhams } from '@/lib/money'
import { read, resetDb, SEED_IDS } from '@/mocks'
import { createMockReportsRepository } from './mock-reports-repository'

const reports = createMockReportsRepository()
const C = SEED_IDS.clients
const balanceAt = (accountId: string, to: string) =>
  read(
    (db) => accountBalances(db.accounts, db.journalEntries, { range: { to } }).get(accountId) ?? 0,
  )

describe('mock reports repository (seed books)', () => {
  beforeEach(() => resetDb())

  it('balance sheet balances and keeps trust money in its own, reconciled section', async () => {
    const bs = await reports.balanceSheet('2026-12-31')
    expect(bs.isBalanced).toBe(true)
    expect(bs.totalAssets).toBe(bs.totalLiabilitiesAndEquity)
    expect(bs.trust.assets.total).toBe(fromDirhams(29_500))
    expect(bs.trust.liabilities.total).toBe(fromDirhams(29_500))
    expect(bs.trust.difference).toBe(0)
    // Firm assets exclude the trust bank account.
    expect(bs.assets.lines.some((l) => l.accountId === 'acc_14')).toBe(false)
  })

  it('income statement nets revenue against expenses', async () => {
    const is = await reports.incomeStatement({ from: '2026-01-01', to: '2026-12-31' })
    expect(is.netIncome).toBe(is.revenue.total - is.expenses.total)
    expect(is.revenue.total).toBeGreaterThan(0)
  })

  it('ages receivables by invoice due date and ties out to the receivables account', async () => {
    const asOf = '2026-12-09'
    const aging = await reports.aging(asOf)
    expect(aging.totals.balance).toBe(balanceAt('acc_13', asOf))
    const nour = aging.rows.find((r) => r.clientId === C.nourTrading)
    const ahmed = aging.rows.find((r) => r.clientId === C.ahmedKhalid)
    expect(nour?.buckets.d31_60).toBe(fromDirhams(10_500)) // due 15 Oct → 55 days
    expect(ahmed?.buckets.d1_30).toBe(fromDirhams(15_750)) // due 14 Nov → 25 days
  })

  it('trust report reconciles bank, liability and the per-client balances', async () => {
    const trust = await reports.trust({ to: '2026-12-09' })
    expect(trust.reconciliation).toEqual({
      bank: fromDirhams(29_500),
      liability: fromDirhams(29_500),
      clients: fromDirhams(29_500),
      reconciled: true,
    })
    expect(trust.rows.find((r) => r.clientId === C.mariamSaeed)?.closing).toBe(fromDirhams(8_000))
  })

  it('returns month-by-month performance ending with the current month', async () => {
    const months = await reports.monthly(6, '2026-12-09')
    expect(months.map((m) => m.from)).toEqual([
      '2026-07-01',
      '2026-08-01',
      '2026-09-01',
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
    ])
    expect(months.at(-1)?.to).toBe('2026-12-31')
    for (const m of months) expect(m.net).toBe(m.revenue - m.expenses)
  })
})
