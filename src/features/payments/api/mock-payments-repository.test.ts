import { beforeEach, describe, expect, it } from 'vitest'
import { AccountingError, accountBalances, clientSummaries } from '@/domain/accounting'
import { fromDirhams } from '@/lib/money'
import { read, resetDb, SEED_IDS } from '@/mocks'
import { createMockPaymentsRepository } from './mock-payments-repository'

const payments = createMockPaymentsRepository()
const C = SEED_IDS.clients
const summary = (clientId: string) =>
  read(
    (db) =>
      clientSummaries(db.accounts, db.journalEntries).get(clientId) ?? { receivable: 0, trust: 0 },
  )
const balance = (accountId: string) =>
  read((db) => accountBalances(db.accounts, db.journalEntries).get(accountId) ?? 0)
const failsWith = (code: string) => (e: unknown) =>
  e instanceof AccountingError && e.issues.some((i) => i.code === code)
const base = { date: '2026-12-08', method: 'bank_transfer' as const, payee: 'محاكم دبي' }

describe('mock payments repository', () => {
  beforeEach(() => resetDb())

  it("pays court fees from a client's trust and lowers only that client's trust balance", async () => {
    const before = summary(C.mariamSaeed)
    const courtFeesBefore = balance('acc_53')
    const p = await payments.create({
      ...base,
      kind: 'court_fee_trust',
      amount: fromDirhams(1_200),
      payFromAccountId: 'acc_14',
      clientId: C.mariamSaeed,
      caseId: SEED_IDS.cases.mariamFamily,
    })
    expect(p.number).toBe('PAY-2026-0003')
    expect(summary(C.mariamSaeed)).toEqual({
      receivable: before.receivable,
      trust: before.trust - fromDirhams(1_200),
    })
    // Not a firm expense.
    expect(balance('acc_53')).toBe(courtFeesBefore)
  })

  it("blocks a trust payment beyond the client's own trust balance and consumes no number", async () => {
    await expect(
      payments.create({
        ...base,
        kind: 'court_fee_trust',
        amount: fromDirhams(9_000), // Mariam holds 8,000
        payFromAccountId: 'acc_14',
        clientId: C.mariamSaeed,
      }),
    ).rejects.toSatisfy(failsWith('TRUST_OVERDRAFT'))
    const ok = await payments.create({
      ...base,
      kind: 'trust_refund',
      payee: 'مريم سعيد',
      amount: fromDirhams(8_000),
      payFromAccountId: 'acc_14',
      clientId: C.mariamSaeed,
    })
    expect(ok.number).toBe('PAY-2026-0003')
    expect(summary(C.mariamSaeed).trust).toBe(0)
  })

  it('refuses to pay a trust kind from the firm bank (no mixing)', async () => {
    await expect(
      payments.create({
        ...base,
        kind: 'court_fee_trust',
        amount: fromDirhams(100),
        payFromAccountId: 'acc_1101',
        clientId: C.mariamSaeed,
      }),
    ).rejects.toSatisfy(failsWith('WRONG_ACCOUNT_KIND'))
  })

  it("charges court fees to the client's receivable when paid from firm money", async () => {
    const before = summary(C.ahmedKhalid).receivable
    await payments.create({
      ...base,
      kind: 'court_fee_receivable',
      amount: fromDirhams(650),
      payFromAccountId: 'acc_1101',
      clientId: C.ahmedKhalid,
    })
    expect(summary(C.ahmedKhalid).receivable).toBe(before + fromDirhams(650))
  })

  it('splits recoverable input VAT on an office expense', async () => {
    const vatBefore = balance('acc_15')
    const rentBefore = balance('acc_52')
    await payments.create({
      ...base,
      payee: 'المالك',
      kind: 'office_expense',
      amount: fromDirhams(10_500),
      vatAmount: fromDirhams(500),
      payFromAccountId: 'acc_1101',
      debitAccountId: 'acc_52',
    })
    expect(balance('acc_52') - rentBefore).toBe(fromDirhams(10_000))
    expect(balance('acc_15') - vatBefore).toBe(fromDirhams(500))
  })

  it('records a partner drawing against the partner current account and tags the partner', async () => {
    const p = await payments.create({
      ...base,
      payee: 'عادل آل علي',
      kind: 'partner_drawing',
      amount: fromDirhams(2_000),
      payFromAccountId: 'acc_1101',
      debitAccountId: 'acc_3201',
    })
    expect(p.partnerId).toBe(SEED_IDS.partners.owner)
  })

  it('cancels a trust payment and restores the client trust balance', async () => {
    const before = summary(C.mariamSaeed).trust
    const p = await payments.create({
      ...base,
      kind: 'court_fee_trust',
      amount: fromDirhams(500),
      payFromAccountId: 'acc_14',
      clientId: C.mariamSaeed,
    })
    const cancelled = await payments.cancel(p.id, { date: '2026-12-09', reason: 'سُدد مرتين' })
    expect(cancelled.status).toBe('cancelled')
    expect(summary(C.mariamSaeed).trust).toBe(before)
  })
})
