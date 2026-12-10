import { beforeEach, describe, expect, it } from 'vitest'
import { AccountingError } from '@/domain/accounting'
import { resetDb, SEED_IDS } from '@/mocks'
import { createMockClientsRepository } from './mock-clients-repository'

const repo = createMockClientsRepository()

describe('mock clients repository', () => {
  beforeEach(() => resetDb())

  it('assigns sequential codes and trims optional fields', async () => {
    const created = await repo.create({
      kind: 'individual',
      name: '  سالم راشد  ',
      phone: ' ',
      email: '',
    })
    expect(created.code).toBe('CL-0005')
    expect(created.name).toBe('سالم راشد')
    expect(created).not.toHaveProperty('phone')
  })

  it('rejects duplicates by normalised Arabic name', async () => {
    await expect(
      repo.create({ kind: 'individual', name: 'احمد خالد المنصورى' }),
    ).rejects.toBeInstanceOf(AccountingError)
  })

  it('refuses to deactivate a client holding trust money, allows it for a clean client', async () => {
    await expect(repo.setActive(SEED_IDS.clients.ahmedKhalid, false)).rejects.toSatisfy(
      (e) => e instanceof AccountingError && e.issues.some((i) => i.code === 'HAS_BALANCE'),
    )
    const ufuq = await repo.setActive(SEED_IDS.clients.ufuqContracting, false)
    expect(ufuq.isActive).toBe(false)
  })
})
