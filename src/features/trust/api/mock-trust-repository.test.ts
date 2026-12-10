import { beforeEach, describe, expect, it } from 'vitest'
import { AccountingError, accountBalances, clientSummaries } from '@/domain/accounting'
import { fromDirhams } from '@/lib/money'
import { read, resetDb, SEED_IDS } from '@/mocks'
import { createMockTrustRepository } from './mock-trust-repository'

const trust = createMockTrustRepository()
const summaries = () =>
  read((db) => Object.fromEntries(clientSummaries(db.accounts, db.journalEntries)))
const balances = () =>
  read((db) => Object.fromEntries(accountBalances(db.accounts, db.journalEntries)))
const C = SEED_IDS.clients
const base = { date: '2026-12-08', trustAccountId: 'acc_14' }

describe('mock trust repository', () => {
  beforeEach(() => resetDb())

  it('posts a numbered, balanced trust entry and updates the client balance', async () => {
    const entry = await trust.record({
      ...base,
      kind: 'deposit',
      clientId: C.mariamSaeed,
      amount: fromDirhams(2_000),
    })
    expect(entry.status).toBe('posted')
    expect(entry.source).toMatchObject({ type: 'trust', number: 'TRS-2026-0001' })
    expect(summaries()[C.mariamSaeed]?.trust).toBe(fromDirhams(10_000))
  })

  it("blocks a disbursement larger than the client's own trust balance, even though the pooled account has enough", async () => {
    // Mariam holds 8,000; the trust bank holds 29,500 in total.
    await expect(
      trust.record({
        ...base,
        kind: 'disbursement',
        clientId: C.mariamSaeed,
        amount: fromDirhams(9_000),
      }),
    ).rejects.toSatisfy(
      (e) => e instanceof AccountingError && e.issues[0]?.code === 'TRUST_OVERDRAFT',
    )
    // Nothing was written, and no TRS number was consumed.
    const ok = await trust.record({
      ...base,
      kind: 'refund',
      clientId: C.mariamSaeed,
      amount: fromDirhams(8_000),
    })
    expect(ok.source.number).toBe('TRS-2026-0001')
  })

  it('applies trust to outstanding fees in two legs and keeps trust bank = trust liability', async () => {
    // Nour owes 10,500 but holds no trust → first deposit, then apply.
    await trust.record({
      ...base,
      kind: 'deposit',
      clientId: C.nourTrading,
      amount: fromDirhams(5_000),
    })
    await trust.record({
      ...base,
      kind: 'apply_to_fees',
      clientId: C.nourTrading,
      amount: fromDirhams(5_000),
      firmAccountId: 'acc_1101',
    })
    const s = summaries()[C.nourTrading]
    expect(s).toEqual({ receivable: fromDirhams(5_500), trust: 0 })
    expect(balances().acc_14).toBe(balances().acc_22)
  })

  it('refuses to apply more than the client owes', async () => {
    await expect(
      trust.record({
        ...base,
        kind: 'apply_to_fees',
        clientId: C.mariamSaeed, // holds 8,000 in trust but owes no fees
        amount: fromDirhams(100),
        firmAccountId: 'acc_1101',
      }),
    ).rejects.toSatisfy(
      (e) => e instanceof AccountingError && e.issues[0]?.code === 'TRUST_APPLY_EXCEEDS_RECEIVABLE',
    )
  })
})
