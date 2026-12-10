import { beforeEach, describe, expect, it } from 'vitest'
import { AccountingError, clientSummaries } from '@/domain/accounting'
import { fromDirhams } from '@/lib/money'
import { read, resetDb, SEED_IDS } from '@/mocks'
import { createMockReceiptsRepository } from './mock-receipts-repository'

const receipts = createMockReceiptsRepository()
const C = SEED_IDS.clients
const D = SEED_IDS.documents
const summary = (clientId: string) =>
  read(
    (db) =>
      clientSummaries(db.accounts, db.journalEntries).get(clientId) ?? { receivable: 0, trust: 0 },
  )
const failsWith = (code: string) => (e: unknown) =>
  e instanceof AccountingError && e.issues.some((i) => i.code === code)

const fees = {
  date: '2026-12-08',
  purpose: 'fees' as const,
  method: 'bank_transfer' as const,
  depositAccountId: 'acc_1101',
}

describe('mock receipts repository', () => {
  beforeEach(() => resetDb())

  it('allocates against an invoice, numbers the voucher and reduces the receivable', async () => {
    const r = await receipts.create({
      ...fees,
      clientId: C.ahmedKhalid,
      amount: fromDirhams(5_000),
      allocations: [{ invoiceId: D.invoiceAhmed, amount: fromDirhams(5_000) }],
    })
    expect(r.number).toBe('RCV-2026-0002')
    // The case is copied from the invoice so case profitability stays right.
    expect(r.allocations[0]?.caseId).toBe(SEED_IDS.cases.ahmedCivil)
    expect(summary(C.ahmedKhalid).receivable).toBe(fromDirhams(10_750))
  })

  it("refuses an allocation larger than the invoice's remaining balance", async () => {
    // Nour's invoice is 21,000 with 10,500 already received.
    await expect(
      receipts.create({
        ...fees,
        clientId: C.nourTrading,
        amount: fromDirhams(11_000),
        allocations: [{ invoiceId: D.invoiceNour, amount: fromDirhams(11_000) }],
      }),
    ).rejects.toSatisfy(failsWith('ALLOCATION_EXCEEDS_BALANCE'))
  })

  it("refuses allocating to another client's invoice", async () => {
    await expect(
      receipts.create({
        ...fees,
        clientId: C.mariamSaeed,
        amount: fromDirhams(100),
        allocations: [{ invoiceId: D.invoiceAhmed, amount: fromDirhams(100) }],
      }),
    ).rejects.toBeInstanceOf(AccountingError)
  })

  it('keeps a trust deposit out of firm money: it raises trust, not revenue or the firm bank', async () => {
    const before = summary(C.mariamSaeed)
    // A trust deposit into the firm's own bank account is refused.
    await expect(
      receipts.create({
        date: '2026-12-08',
        purpose: 'trust',
        clientId: C.mariamSaeed,
        amount: fromDirhams(3_000),
        method: 'bank_transfer',
        depositAccountId: 'acc_1101',
        allocations: [],
      }),
    ).rejects.toBeInstanceOf(AccountingError)
    const r = await receipts.create({
      date: '2026-12-08',
      purpose: 'trust',
      clientId: C.mariamSaeed,
      amount: fromDirhams(3_000),
      method: 'bank_transfer',
      depositAccountId: 'acc_14',
      allocations: [],
    })
    expect(summary(C.mariamSaeed)).toEqual({
      receivable: before.receivable,
      trust: before.trust + fromDirhams(3_000),
    })
    expect(r.status).toBe('posted')
  })

  it('cancelling a fees receipt re-opens the invoice balance', async () => {
    const r = await receipts.cancel(D.receiptNour, { date: '2026-12-08', reason: 'شيك مرتد' })
    expect(r.status).toBe('cancelled')
    expect(summary(C.nourTrading).receivable).toBe(fromDirhams(21_000))
  })
})
