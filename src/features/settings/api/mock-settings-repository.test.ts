import { beforeEach, describe, expect, it } from 'vitest'
import { AccountingError } from '@/domain/accounting'
import { read, reserveNumber, resetDb, write } from '@/mocks'
import { createMockSettingsRepository } from './mock-settings-repository'

const settings = createMockSettingsRepository()
const failsWith = (code: string) => (e: unknown) =>
  e instanceof AccountingError && e.issues.some((i) => i.code === code)

describe('mock settings repository', () => {
  beforeEach(() => resetDb())

  it('numbers new documents with the configured prefix and padding', async () => {
    const current = await settings.get()
    await settings.update({
      ...current,
      numbering: { padding: 5, prefixes: { ...current.numbering.prefixes, invoice: 'FAT' } },
    })
    const number = write((db) => reserveNumber(db, 'invoice', 2026))
    expect(number).toBe('FAT-2026-00001')
    expect(await settings.sequences()).toMatchObject({ 'FAT-2026': 1, 'INV-2026': 2 })
  })

  it('refuses two document types sharing a prefix (and keeps the old settings)', async () => {
    const current = await settings.get()
    await expect(
      settings.update({
        ...current,
        numbering: {
          ...current.numbering,
          prefixes: { ...current.numbering.prefixes, receipt: 'INV' },
        },
      }),
    ).rejects.toSatisfy(failsWith('DUPLICATE_CODE'))
    expect(read((db) => db.settings.numbering.prefixes.receipt)).toBe('RCV')
  })

  it('refuses malformed prefixes and VAT rates', async () => {
    const current = await settings.get()
    await expect(
      settings.update({
        ...current,
        numbering: {
          ...current.numbering,
          prefixes: { ...current.numbering.prefixes, quote: 'q-1' },
        },
      }),
    ).rejects.toSatisfy(failsWith('INVALID_CODE'))
    await expect(
      settings.update({ ...current, vat: { ...current.vat, rateBp: 12_000 } }),
    ).rejects.toSatisfy(failsWith('INVALID_AMOUNT'))
  })
})
