import { describe, expect, it } from 'vitest'
import { AccountingError } from './errors'
import { caseFinancials, clientSummaries } from './financials'
import { buildStatement, entriesFor } from './subledger'
import { accounts, entry, line } from './test-fixtures'
import { buildTrustLines, trustOverdraftIssues } from './trust'
import { entryTotals } from './journal'
import { fils } from '@/lib/money'

const c1 = { clientId: 'c1', caseId: 'k1' }
const books = [
  // Invoice 10,000 fees on case k1.
  entry('1', '2026-01-10', [line('ar', 10_000, 0, c1), line('civil', 0, 10_000, c1)]),
  // Client pays 4,000 into the firm bank.
  entry('2', '2026-02-01', [line('bank', 4_000, 0), line('ar', 0, 4_000, { clientId: 'c1' })]),
  // Firm spends 700 rent-like expense on the case.
  entry('3', '2026-02-05', [line('rent', 700, 0, c1), line('bank', 0, 700)]),
  // Trust: deposit 5,000, spend 1,200 on court fees for the case.
  entry('4', '2026-03-01', [line('trustBank', 5_000, 0), line('trust', 0, 5_000, c1)]),
  entry('5', '2026-03-02', [line('trust', 1_200, 0, c1), line('trustBank', 0, 1_200)]),
  // Draft must be ignored.
  entry('6', '2026-03-03', [line('ar', 999, 0, c1), line('civil', 0, 999, c1)], {
    status: 'draft',
    number: null,
  }),
]

describe('clientSummaries', () => {
  it('keeps receivables and trust apart', () => {
    expect(clientSummaries(accounts, books).get('c1')).toEqual({ receivable: 6_000, trust: 3_800 })
  })
})

describe('caseFinancials', () => {
  it('computes revenue, expenses, profit, billing and trust usage', () => {
    expect(caseFinancials(accounts, books).get('k1')).toEqual({
      revenue: 10_000,
      expenses: 700,
      profit: 9_300,
      billed: 10_000,
      collected: 0, // the payment line was not tagged with the case
      outstanding: 10_000,
      trustReceived: 5_000,
      trustSpent: 1_200,
    })
  })
})

describe('buildStatement', () => {
  const receivables = new Set(['ar'])
  it('builds a client statement with running balance', () => {
    const s = buildStatement(books, {
      accountIds: receivables,
      normalSide: 'debit',
      key: 'clientId',
      id: 'c1',
    })
    expect(s.rows.map((r) => r.balance)).toEqual([10_000, 6_000])
    expect(s.closing).toBe(6_000)
    expect(s.totals).toEqual({ debit: 10_000, credit: 4_000 })
  })

  it('carries prior movement into the opening balance', () => {
    const s = buildStatement(books, {
      accountIds: receivables,
      normalSide: 'debit',
      key: 'clientId',
      id: 'c1',
      range: { from: '2026-02-01' },
    })
    expect(s.opening).toBe(10_000)
    expect(s.rows).toHaveLength(1)
    expect(s.closing).toBe(6_000)
  })

  it('uses the credit side for trust ledgers and returns the opening when there is no movement', () => {
    const trust = buildStatement(books, {
      accountIds: new Set(['trust']),
      normalSide: 'credit',
      key: 'clientId',
      id: 'c1',
    })
    expect(trust.rows.map((r) => r.balance)).toEqual([5_000, 3_800])
    const empty = buildStatement(books, {
      accountIds: new Set(['trust']),
      normalSide: 'credit',
      key: 'clientId',
      id: 'c1',
      range: { from: '2026-04-01' },
    })
    expect(empty).toMatchObject({ opening: 3_800, closing: 3_800, rows: [] })
  })

  it('entriesFor finds entries touching a case', () => {
    expect(entriesFor(books, 'caseId', 'k1').map((e) => e.id)).toEqual(['1', '3', '4', '5', '6'])
  })
})

describe('buildTrustLines', () => {
  const base = { clientId: 'c1', caseId: 'k1', trustAccountId: 'trustBank' }

  it('deposit credits the client trust liability against the trust bank', () => {
    const lines = buildTrustLines(
      { ...base, kind: 'deposit', amount: fils(2_000) },
      accounts,
      books,
    )
    expect(lines).toMatchObject([
      { accountId: 'trustBank', debit: 2_000 },
      { accountId: 'trust', credit: 2_000, clientId: 'c1', caseId: 'k1' },
    ])
  })

  it('apply_to_fees moves money in two balanced legs and never mixes accounts', () => {
    const lines = buildTrustLines(
      { ...base, kind: 'apply_to_fees', amount: fils(3_000), firmAccountId: 'bank' },
      accounts,
      books,
    )
    expect(lines.map((l) => [l.accountId, l.debit, l.credit])).toEqual([
      ['trust', 3_000, 0],
      ['ar', 0, 3_000],
      ['bank', 3_000, 0],
      ['trustBank', 0, 3_000],
    ])
    expect(entryTotals(lines).isBalanced).toBe(true)
  })

  it('refuses to apply more than the client owes', () => {
    expect(() =>
      buildTrustLines(
        { ...base, kind: 'apply_to_fees', amount: fils(7_000), firmAccountId: 'bank' },
        accounts,
        books,
      ),
    ).toThrow(AccountingError)
  })

  it('rejects firm accounts as the trust account and trust accounts as the firm account', () => {
    const run = (trustAccountId: string, firmAccountId?: string) => {
      try {
        buildTrustLines(
          {
            ...base,
            trustAccountId,
            kind: 'apply_to_fees',
            amount: fils(100),
            ...(firmAccountId ? { firmAccountId } : {}),
          },
          accounts,
          books,
        )
        return []
      } catch (e) {
        return (e as AccountingError).issues.map((i) => i.code)
      }
    }
    expect(run('bank', 'bank')).toEqual(['WRONG_ACCOUNT_KIND'])
    expect(run('trustBank', 'trustBank')).toEqual(['WRONG_ACCOUNT_KIND'])
  })

  it('a refund larger than the balance is caught by the overdraft rule', () => {
    const lines = buildTrustLines({ ...base, kind: 'refund', amount: fils(4_000) }, accounts, books)
    const posted = books.filter((b) => b.status === 'posted')
    const withIds = lines.map((l, i) => ({ ...l, id: `t${i}` }))
    expect(trustOverdraftIssues(withIds, accounts, posted).map((i) => i.code)).toEqual([
      'TRUST_OVERDRAFT',
    ])
  })
})
