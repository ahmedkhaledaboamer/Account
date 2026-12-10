import { describe, expect, it } from 'vitest'
import { accountBalances, signedBalance, subledgerTotals, totalsByAccount } from './balances'
import { buildLedger } from './ledger'
import { buildTrialBalance } from './trial-balance'
import { accountIdsUnderTag, indexAccounts } from './tree'
import { accounts, entry, line } from './test-fixtures'
import { fils } from '@/lib/money'

// A small set of books:
const entries = [
  entry('1', '2026-01-01', [line('bank', 100_000, 0), line('capital', 0, 100_000)], {
    source: { type: 'opening' },
  }),
  entry('2', '2026-01-10', [line('ar', 50_000, 0, { clientId: 'c1' }), line('civil', 0, 50_000)]),
  entry('3', '2026-01-15', [line('bank', 30_000, 0), line('ar', 0, 30_000, { clientId: 'c1' })]),
  entry('4', '2026-02-01', [line('rent', 20_000, 0), line('bank', 0, 20_000)]),
  entry('5', '2026-02-05', [
    line('trustBank', 40_000, 0),
    line('trust', 0, 40_000, { clientId: 'c1' }),
  ]),
  entry('6', '2026-02-06', [
    line('trustBank', 10_000, 0),
    line('trust', 0, 10_000, { clientId: 'c2' }),
  ]),
  entry('7', '2026-02-20', [
    line('trust', 15_000, 0, { clientId: 'c1' }),
    line('trustBank', 0, 15_000),
  ]),
  // Drafts never count:
  entry('8', '2026-02-21', [line('rent', 999, 0), line('bank', 0, 999)], {
    status: 'draft',
    number: null,
  }),
]
const byId = indexAccounts(accounts)
const acct = (id: string) =>
  byId.get(id) ??
  (() => {
    throw new Error(id)
  })()

describe('balances', () => {
  it('signedBalance respects normal side', () => {
    expect(signedBalance({ debit: fils(10), credit: fils(3) }, 'asset')).toBe(7)
    expect(signedBalance({ debit: fils(10), credit: fils(3) }, 'liability')).toBe(-7)
  })

  it('ignores drafts and rolls up to groups', () => {
    const b = accountBalances(accounts, entries)
    expect(b.get('bank')).toBe(110_000) // 100k + 30k − 20k
    expect(b.get('banks')).toBe(110_000)
    expect(b.get('ar')).toBe(20_000)
    expect(b.get('trustBank')).toBe(35_000)
    expect(b.get('assets')).toBe(165_000)
    expect(b.get('trust')).toBe(35_000)
    expect(b.get('capital')).toBe(100_000)
    expect(b.get('rev')).toBe(50_000)
    expect(b.get('exp')).toBe(20_000)
  })

  it('accounting equation holds: assets = liabilities + equity + (revenue − expenses)', () => {
    const b = accountBalances(accounts, entries)
    const v = (id: string) => b.get(id) ?? 0
    expect(v('assets')).toBe(v('liab') + v('equity') + v('rev') - v('exp'))
  })

  it('filters by date range', () => {
    const jan = totalsByAccount(entries, { range: { from: '2026-01-01', to: '2026-01-31' } })
    expect(jan.get('rent')).toBeUndefined()
    expect(jan.get('bank')).toEqual({ debit: 130_000, credit: 0 })
  })

  it('computes trust balance per client from the trust liability sub-ledger', () => {
    const trust = subledgerTotals(
      entries,
      accountIdsUnderTag(accounts, 'trust_liability'),
      'clientId',
    )
    expect(signedBalance(trust.get('c1') ?? { debit: fils(0), credit: fils(0) }, 'liability')).toBe(
      25_000,
    )
    expect(signedBalance(trust.get('c2') ?? { debit: fils(0), credit: fils(0) }, 'liability')).toBe(
      10_000,
    )
  })
})

describe('ledger', () => {
  it('computes opening, running and closing balances', () => {
    const ledger = buildLedger(acct('bank'), accounts, entries, { from: '2026-01-15' })
    expect(ledger.opening).toBe(100_000)
    expect(ledger.rows.map((r) => [r.entryNumber, r.debit, r.credit, r.balance])).toEqual([
      ['JE-2026-0003', 30_000, 0, 130_000],
      ['JE-2026-0004', 0, 20_000, 110_000],
    ])
    expect(ledger.closing).toBe(110_000)
    expect(ledger.totals).toEqual({ debit: 30_000, credit: 20_000 })
  })

  it('credit-normal accounts run on the credit side and groups include children', () => {
    const trust = buildLedger(acct('trust'), accounts, entries)
    expect(trust.rows.map((r) => r.balance)).toEqual([40_000, 50_000, 35_000])
    const assets = buildLedger(acct('assets'), accounts, entries, { to: '2026-01-31' })
    expect(assets.closing).toBe(150_000)
  })
})

describe('trial balance', () => {
  it('is balanced and splits balances by side', () => {
    const tb = buildTrialBalance(accounts, entries, { from: '2026-02-01', to: '2026-02-28' })
    expect(tb.isBalanced).toBe(true)
    const row = (id: string) => tb.rows.find((r) => r.account.id === id)
    expect(row('bank')?.opening).toEqual({ debit: 130_000, credit: 0 })
    expect(row('bank')?.period).toEqual({ debit: 0, credit: 20_000 })
    expect(row('bank')?.closing).toEqual({ debit: 110_000, credit: 0 })
    expect(row('trust')?.closing).toEqual({ debit: 0, credit: 35_000 })
    expect(tb.totals.closing.debit).toBe(tb.totals.closing.credit)
    expect(row('assets')).toBeUndefined() // groups excluded by default
  })

  it('optionally includes rolled-up groups without double counting totals', () => {
    const tb = buildTrialBalance(accounts, entries, {}, { includeGroups: true })
    expect(tb.rows.find((r) => r.account.id === 'assets')?.closing.debit).toBe(165_000)
    expect(tb.isBalanced).toBe(true)
    expect(tb.totals.closing.debit).toBe(185_000) // bank 110 + ar 20 + trustBank 35 + rent 20
  })

  it('hides zero rows by default', () => {
    const tb = buildTrialBalance(accounts, entries)
    expect(tb.rows.some((r) => r.account.id === 'cash')).toBe(false)
    expect(
      buildTrialBalance(accounts, entries, {}, { hideZero: false }).rows.some(
        (r) => r.account.id === 'cash',
      ),
    ).toBe(true)
  })
})
