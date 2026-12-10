import { describe, expect, it } from 'vitest'
import {
  ageReceivables,
  agingBucketFor,
  buildBalanceSheet,
  buildIncomeStatement,
  netIncome,
  performanceByPeriod,
  positionsAt,
  subledgerMovements,
} from './statements'
import { accounts, entry, line } from './test-fixtures'

const c1 = { clientId: 'c1', caseId: 'k1' }
const books = [
  // Prior fiscal year: consultation invoiced to c2 (never paid).
  entry('1', '2025-12-20', [line('ar', 2_000, 0, { clientId: 'c2' }), line('consult', 0, 2_000)]),
  // Invoice to c1: 10,000 fees + 500 VAT, due 25 Jan.
  entry(
    '2',
    '2026-01-10',
    [line('ar', 10_500, 0, c1), line('civil', 0, 10_000, c1), line('vatOut', 0, 500)],
    { source: { type: 'invoice', id: 'inv1', number: 'INV-2026-0001' } },
  ),
  // c1 pays 4,000.
  entry('3', '2026-02-01', [line('bank', 4_000, 0), line('ar', 0, 4_000, { clientId: 'c1' })]),
  // Rent.
  entry('4', '2026-02-05', [line('rent', 700, 0), line('bank', 0, 700)]),
  // Trust: deposit 5,000 then spend 1,200 for c1.
  entry('5', '2026-03-01', [line('trustBank', 5_000, 0), line('trust', 0, 5_000, c1)]),
  entry('6', '2026-03-02', [line('trust', 1_200, 0, c1), line('trustBank', 0, 1_200)]),
  // Capital injection and an owner drawing.
  entry('7', '2026-03-10', [line('bank', 20_000, 0), line('capital', 0, 20_000)]),
  entry('8', '2026-03-15', [line('owner', 1_000, 0, { partnerId: 'p1' }), line('bank', 0, 1_000)]),
  // Invoice to c3 cancelled by a reversal → drops out of aging.
  entry('9', '2026-03-20', [line('ar', 500, 0, { clientId: 'c3' }), line('consult', 0, 500)], {
    reversedById: '10',
  }),
  entry('10', '2026-03-25', [line('consult', 500, 0), line('ar', 0, 500, { clientId: 'c3' })], {
    reversalOfId: '9',
    source: { type: 'reversal', number: 'JE-2026-0009' },
  }),
  // c4 pays 300 on account with nothing invoiced yet.
  entry('11', '2026-03-28', [line('bank', 300, 0), line('ar', 0, 300, { clientId: 'c4' })]),
  // Drafts never count.
  entry('12', '2026-03-29', [line('ar', 999, 0, c1), line('civil', 0, 999, c1)], {
    status: 'draft',
    number: null,
  }),
]

describe('netIncome', () => {
  it('is revenue minus expenses for posted entries in range', () => {
    expect(netIncome(accounts, books, { from: '2026-01-01', to: '2026-12-31' })).toBe(9_300)
    expect(netIncome(accounts, books)).toBe(11_300)
  })
})

describe('buildIncomeStatement', () => {
  it('rolls revenue and expenses up the tree and computes the margin', () => {
    const is = buildIncomeStatement(accounts, books, { from: '2026-01-01', to: '2026-12-31' })
    expect(is.revenue.total).toBe(10_000)
    expect(is.expenses.total).toBe(700)
    expect(is.netIncome).toBe(9_300)
    expect(is.marginPercent).toBeCloseTo(93)
    // Group then child, root header omitted; zero accounts hidden (consult nets to 0).
    expect(is.revenue.lines.map((l) => [l.code, l.depth, l.amount])).toEqual([
      ['41', 0, 10_000],
      ['4101', 1, 10_000],
    ])
  })

  it('reports no margin when there is no revenue', () => {
    expect(
      buildIncomeStatement(accounts, books, { from: '2026-02-01', to: '2026-02-28' }).marginPercent,
    ).toBeNull()
  })
})

describe('buildBalanceSheet', () => {
  const bs = buildBalanceSheet(accounts, books, {
    asOf: '2026-03-31',
    fiscalYearStart: '2026-01-01',
  })

  it('balances: assets = liabilities + equity (with unclosed earnings)', () => {
    expect(bs.totalAssets).toBe(34_600)
    expect(bs.totalLiabilitiesAndEquity).toBe(34_600)
    expect(bs.isBalanced).toBe(true)
  })

  it('keeps client trust money out of the firm sections', () => {
    expect(bs.assets.total).toBe(30_800) // bank 22,300 + receivables 8,500
    expect(bs.assets.lines.some((l) => l.accountId === 'trustBank')).toBe(false)
    expect(bs.liabilities.lines.some((l) => l.accountId === 'trust')).toBe(false)
    expect(bs.trust.assets.total).toBe(3_800)
    expect(bs.trust.liabilities.total).toBe(3_800)
    expect(bs.trust.difference).toBe(0)
  })

  it('splits earnings into prior years (retained) and the current fiscal year', () => {
    expect(bs.retainedEarnings).toBe(2_000)
    expect(bs.currentEarnings).toBe(9_300)
    // Capital 20,000, partner drawings −1,000, earnings 11,300.
    expect(bs.equity.total).toBe(30_300)
    expect(bs.equity.lines.find((l) => l.accountId === 'owner')?.amount).toBe(-1_000)
  })
})

describe('ageReceivables', () => {
  const report = ageReceivables(books, {
    accountIds: new Set(['ar']),
    asOf: '2026-03-31',
    dueDateOf: (e) => (e.source.id === 'inv1' ? '2026-01-25' : undefined),
  })
  const row = (id: string) => report.rows.find((r) => r.clientId === id)

  it('applies payments FIFO and buckets the rest by days past due', () => {
    // 10,500 due 25 Jan − 4,000 paid = 6,500, 65 days overdue.
    expect(row('c1')).toMatchObject({ balance: 6_500, oldestDueDate: '2026-01-25' })
    expect(row('c1')?.buckets.d61_90).toBe(6_500)
    expect(row('c2')?.buckets.d90_plus).toBe(2_000)
  })

  it('drops invoices cancelled by a reversal and shows unapplied credit', () => {
    expect(row('c3')).toBeUndefined()
    expect(row('c4')).toMatchObject({ unapplied: 300, balance: -300 })
  })

  it('totals equal the receivables ledger balance', () => {
    // 2,000 + 10,500 − 4,000 + 500 − 500 − 300
    expect(report.totals.balance).toBe(8_200)
    expect(report.rows[0]?.clientId).toBe('c1') // largest first
  })

  it('uses inclusive bucket boundaries', () => {
    expect([0, 1, 30, 31, 60, 61, 90, 91].map(agingBucketFor)).toEqual([
      'current',
      'd1_30',
      'd1_30',
      'd31_60',
      'd31_60',
      'd61_90',
      'd61_90',
      'd90_plus',
    ])
  })
})

describe('subledgerMovements', () => {
  it('gives opening / in / out / closing per client for trust', () => {
    const m = subledgerMovements(books, {
      accountIds: new Set(['trust']),
      key: 'clientId',
      normalSide: 'credit',
      range: { from: '2026-03-02', to: '2026-03-31' },
    })
    expect(m.get('c1')).toEqual({
      id: 'c1',
      opening: 5_000,
      increase: 0,
      decrease: 1_200,
      closing: 3_800,
    })
  })

  it('tracks partner drawings on the partner current account', () => {
    const m = subledgerMovements(books, {
      accountIds: new Set(['owner']),
      key: 'partnerId',
      normalSide: 'credit',
    })
    expect(m.get('p1')).toMatchObject({ decrease: 1_000, closing: -1_000 })
  })
})

describe('performanceByPeriod', () => {
  it('splits revenue and expenses by period', () => {
    const months = [
      { from: '2026-01-01', to: '2026-01-31' },
      { from: '2026-02-01', to: '2026-02-28' },
      { from: '2026-03-01', to: '2026-03-31' },
    ]
    expect(
      performanceByPeriod(accounts, books, months).map((p) => [p.revenue, p.expenses, p.net]),
    ).toEqual([
      [10_000, 0, 10_000],
      [0, 700, -700],
      [0, 0, 0], // the reversed 500 nets out
    ])
  })
})

describe('positionsAt', () => {
  it('gives cash + bank, receivables and trust at each date (drafts and later entries excluded)', () => {
    const ends = ['2026-01-31', '2026-02-28', '2026-03-31']
    expect(
      positionsAt(accounts, books, ends).map((p) => [p.asOf, p.liquid, p.receivables, p.trust]),
    ).toEqual([
      ['2026-01-31', 0, 12_500, 0],
      ['2026-02-28', 3_300, 8_500, 0],
      // +20,000 capital −1,000 drawing +300 on account; the reversed invoice nets out
      ['2026-03-31', 22_600, 8_200, 3_800],
    ])
  })

  it('keeps the caller’s order and handles dates before any entry', () => {
    const out = positionsAt(accounts, books, ['2026-03-31', '2025-01-01'])
    expect(out.map((p) => p.asOf)).toEqual(['2026-03-31', '2025-01-01'])
    expect(out[1]).toMatchObject({ liquid: 0, receivables: 0, trust: 0 })
  })
})
