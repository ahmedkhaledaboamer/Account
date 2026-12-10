import { describe, expect, it } from 'vitest'
import {
  accountBalances,
  buildTrialBalance,
  validateEntry,
  indexAccounts,
} from '@/domain/accounting'
import { DOC_PREFIXES } from '@/lib/numbering'
import { migrate, read, reserveNumber, resetDb, write, type DbState } from './db'
import { assertDimensions } from './posting'

describe('mock db seed', () => {
  it('seeds a valid chart and balanced books', () => {
    const { accounts, journalEntries } = read((db) => db)
    expect(accounts.length).toBeGreaterThan(30)
    const byId = indexAccounts(accounts)
    for (const e of journalEntries.filter((x) => x.status === 'posted')) {
      expect(validateEntry(e, byId), e.memo).toEqual([])
    }
    expect(buildTrialBalance(accounts, journalEntries).isBalanced).toBe(true)
  })

  it('keeps client trust money separate and positive', () => {
    const { accounts, journalEntries } = read((db) => db)
    const balances = accountBalances(accounts, journalEntries)
    expect(balances.get('acc_14')).toBe(2_950_000) // 25,000 − 3,500 + 8,000 AED
    expect(balances.get('acc_22')).toBe(balances.get('acc_14'))
  })

  it('numbers entries sequentially and reverses the mistaken entry', () => {
    const { journalEntries } = read((db) => db)
    const numbers = journalEntries.filter((e) => e.number).map((e) => e.number)
    expect(numbers[0]).toBe('JE-2026-0001')
    expect(new Set(numbers).size).toBe(numbers.length)
    expect(journalEntries.some((e) => e.reversalOfId)).toBe(true)
  })

  it('writes are atomic: a throwing mutation changes nothing', () => {
    const before = read((db) => db.accounts.length)
    expect(() =>
      write((db) => {
        db.accounts.pop()
        throw new Error('boom')
      }),
    ).toThrow('boom')
    expect(read((db) => db.accounts.length)).toBe(before)
  })

  it('reserves numbers per configured prefix and year', () => {
    write((db) => {
      db.settings.numbering.prefixes.invoice = 'TST'
    })
    const n = write((db) => reserveNumber(db, 'invoice', 2031))
    const m = write((db) => reserveNumber(db, 'invoice', 2031))
    expect([n, m]).toEqual(['TST-2031-0001', 'TST-2031-0002'])
    resetDb()
  })
})

describe('seed clients and cases', () => {
  it('every journal line references an existing client / case of that client', () => {
    read((db) => {
      for (const e of db.journalEntries) assertDimensions(db, e.lines)
      expect(db.cases.every((k) => db.clients.some((c) => c.id === k.clientId))).toBe(true)
    })
  })
})

describe('mock db migrations', () => {
  it('upgrades a v4 database in place, keeping user data', () => {
    const v4 = structuredClone(read((db) => db)) as DbState
    v4.version = 4
    // v4 had no configurable prefixes and no invoice subjects.
    ;(v4.settings.numbering as { prefixes?: unknown }).prefixes = undefined
    for (const inv of v4.invoices) delete inv.subject
    const [firstClient] = v4.clients
    if (firstClient) firstClient.name = 'اسم عدّله المستخدم'

    const upgraded = migrate(v4)
    expect(upgraded?.version).toBe(read((db) => db.version))
    expect(upgraded?.settings.numbering.prefixes).toEqual(DOC_PREFIXES)
    expect(upgraded?.clients[0]?.name).toBe('اسم عدّله المستخدم')
    const fromQuote = upgraded?.invoices.find((i) => i.quoteId)
    expect(fromQuote?.subject).toBe(
      upgraded?.quotes.find((q) => q.id === fromQuote?.quoteId)?.title,
    )
  })

  it('adds English names only to seeded records the user has not renamed (v5 → latest)', () => {
    const v5 = structuredClone(read((db) => db)) as DbState
    v5.version = 5
    for (const a of v5.accounts) delete a.nameEn
    for (const c of v5.clients) delete c.nameEn
    for (const p of v5.partners) delete p.nameEn
    const [kept, renamed] = v5.clients
    if (renamed) renamed.name = 'موكل أعاد المستخدم تسميته'

    const upgraded = migrate(v5)
    expect(upgraded?.accounts.find((a) => a.code === '1101')?.nameEn).toBe('Bank — current account')
    expect(upgraded?.clients.find((c) => c.id === kept?.id)?.nameEn).toBeTruthy()
    expect(upgraded?.clients.find((c) => c.id === renamed?.id)?.nameEn).toBeUndefined()
    expect(upgraded?.partners[0]?.nameEn).toBe('Aadel Obaid Mobarak Al Ali')
  })

  it('re-seeds anything older than the oldest known migration', () => {
    const ancient = { ...structuredClone(read((db) => db)), version: 2 } as DbState
    expect(migrate(ancient)).toBeNull()
  })
})
