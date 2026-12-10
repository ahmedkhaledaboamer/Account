import { beforeEach, describe, expect, it } from 'vitest'
import { AccountingError } from '@/domain/accounting'
import { fromDirhams } from '@/lib/money'
import { read, resetDb, SEED_IDS } from '@/mocks'
import { createMockPartnersRepository } from './mock-partners-repository'

const partners = createMockPartnersRepository()
const OWNER = SEED_IDS.partners.owner
const failsWith = (code: string) => (e: unknown) =>
  e instanceof AccountingError && e.issues.some((i) => i.code === code)
const owner = async () => {
  const found = (await partners.overview()).partners.find((p) => p.id === OWNER)
  if (!found) throw new Error('seed owner missing')
  return found
}

describe('mock partners repository', () => {
  beforeEach(() => resetDb())

  it('opens a current account (جاري الشريك) under the partners group for a new partner', async () => {
    const o = await owner()
    await partners.update(OWNER, { name: o.name, sharePercent: 60, isActive: true })
    const p = await partners.create({ name: 'سارة المنصوري', sharePercent: 40 })

    const account = read((db) => db.accounts.find((a) => a.id === p.accountId))
    expect(account).toMatchObject({
      code: '3202',
      name: 'جاري الشريك — سارة المنصوري',
      isGroup: false,
    })
    const overview = await partners.overview()
    expect(overview.totalShare).toBe(100)
  })

  it('keeps active profit shares at or below 100%', async () => {
    await expect(partners.create({ name: 'شريك جديد', sharePercent: 1 })).rejects.toSatisfy(
      failsWith('INVALID_AMOUNT'),
    )
    expect(read((db) => db.partners.length)).toBe(1)
  })

  it('posts a deposit into firm money and credits the partner', async () => {
    const before = await owner()
    const entry = await partners.deposit({
      partnerId: OWNER,
      date: '2026-12-08',
      amount: fromDirhams(10_000),
      accountId: 'acc_1101',
      method: 'bank_transfer',
    })
    expect(entry.status).toBe('posted')
    expect(entry.source.type).toBe('partner')
    expect(entry.lines).toEqual([
      expect.objectContaining({ accountId: 'acc_1101', debit: fromDirhams(10_000) }),
      expect.objectContaining({
        accountId: before.accountId,
        credit: fromDirhams(10_000),
        partnerId: OWNER,
      }),
    ])
    expect((await owner()).balance).toBe(before.balance + fromDirhams(10_000))
  })

  it('never takes a partner deposit into the client trust bank account', async () => {
    await expect(
      partners.deposit({
        partnerId: OWNER,
        date: '2026-12-08',
        amount: fromDirhams(500),
        accountId: 'acc_14',
        method: 'bank_transfer',
      }),
    ).rejects.toSatisfy(failsWith('WRONG_ACCOUNT_KIND'))
  })

  it('refuses to deactivate a partner whose current account is not settled', async () => {
    const o = await owner()
    expect(o.balance).not.toBe(0) // seed: the owner drew 5,000
    await expect(
      partners.update(OWNER, { name: o.name, sharePercent: o.sharePercent, isActive: false }),
    ).rejects.toSatisfy(failsWith('INVALID_STATUS'))
  })
})
