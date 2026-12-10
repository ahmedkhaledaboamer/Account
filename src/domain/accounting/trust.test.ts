import { describe, expect, it } from 'vitest'
import { clientTrustBalance, clientTrustBalances, trustOverdraftIssues } from './trust'
import { accounts, entry, line } from './test-fixtures'

const books = [
  entry('1', '2026-02-01', [
    line('trustBank', 40_000, 0),
    line('trust', 0, 40_000, { clientId: 'c1' }),
  ]),
  entry('2', '2026-02-02', [
    line('trustBank', 10_000, 0),
    line('trust', 0, 10_000, { clientId: 'c2' }),
  ]),
  entry('3', '2026-02-03', [
    line('trust', 15_000, 0, { clientId: 'c1' }),
    line('trustBank', 0, 15_000),
  ]),
]

describe('client trust balances', () => {
  it('tracks each client separately', () => {
    expect(Object.fromEntries(clientTrustBalances(accounts, books))).toEqual({
      c1: 25_000,
      c2: 10_000,
    })
    expect(clientTrustBalance(accounts, books, 'unknown')).toBe(0)
  })

  it('allows spending up to the available balance', () => {
    const spend = [line('trust', 25_000, 0, { clientId: 'c1' }), line('trustBank', 0, 25_000)]
    expect(trustOverdraftIssues(spend, accounts, books)).toEqual([])
  })

  it('blocks spending more than the client holds — even if the pooled trust account has enough', () => {
    const spend = [line('trust', 30_000, 0, { clientId: 'c2' }), line('trustBank', 0, 30_000)]
    const issues = trustOverdraftIssues(spend, accounts, books, () => 'منى')
    expect(issues.map((i) => i.code)).toEqual(['TRUST_OVERDRAFT'])
    expect(issues[0]?.message.ar).toContain('منى')
    expect(issues[0]?.message.en).toContain('Not enough trust balance for client "منى"')
  })

  it('deposits never trigger the check', () => {
    expect(
      trustOverdraftIssues(
        [line('trust', 0, 5, { clientId: 'new' }), line('trustBank', 5, 0)],
        accounts,
        books,
      ),
    ).toEqual([])
  })
})
