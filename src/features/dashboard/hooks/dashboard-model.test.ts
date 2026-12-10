import { describe, expect, it } from 'vitest'
import type { Account, JournalEntry } from '@/domain/accounting'
import type { InvoiceSummary } from '@/features/invoices'
import { fils, type Fils } from '@/lib/money'
import { entryAmount, firmPosition, overdueSummary, recentEntries } from './dashboard-model'

const account = (id: string, tag?: Account['tag']): Account =>
  ({
    id,
    code: id,
    name: id,
    type: 'asset',
    parentId: null,
    isGroup: false,
    isActive: true,
    tag,
  }) as Account

describe('firmPosition', () => {
  const accounts = [
    account('banks', 'bank'),
    account('cash', 'cash'),
    account('ar', 'receivables'),
    account('trustBank', 'trust_bank'),
  ]
  const balances = new Map<string, Fils>([
    ['banks', fils(500_00)],
    ['cash', fils(20_00)],
    ['ar', fils(300_00)],
    ['trustBank', fils(9_999_00)],
  ])

  it('sums the firm money and keeps client trust money out of it', () => {
    expect(firmPosition(accounts, balances)).toEqual({
      cash: 20_00,
      bank: 500_00,
      liquid: 520_00,
      receivables: 300_00,
    })
  })

  it('treats missing balances as zero', () => {
    expect(firmPosition(accounts, new Map()).liquid).toBe(0)
  })
})

describe('overdueSummary', () => {
  const invoice = (id: string, dueDate: string, balance: number, overdue = true) =>
    ({
      id,
      dueDate,
      balance: fils(balance),
      displayStatus: overdue ? 'overdue' : 'unpaid',
    }) as InvoiceSummary

  it('keeps overdue invoices only, most overdue first, and totals their balances', () => {
    const summary = overdueSummary(
      [
        invoice('a', '2026-11-30', 100),
        invoice('b', '2026-10-01', 50),
        invoice('c', '2026-12-31', 999, false),
      ],
      '2026-12-09',
    )
    expect(summary.count).toBe(2)
    expect(summary.balance).toBe(150)
    expect(summary.items.map((i) => [i.invoice.id, i.daysOverdue])).toEqual([
      ['b', 69],
      ['a', 9],
    ])
  })
})

describe('recentEntries', () => {
  const entry = (id: string, date: string, status: JournalEntry['status'] = 'posted') =>
    ({
      id,
      date,
      status,
      number: id,
      createdAt: '2026-01-01T00:00:00Z',
      lines: [
        { debit: fils(70), credit: fils(0) },
        { debit: fils(0), credit: fils(70) },
      ],
    }) as JournalEntry

  it('lists posted entries newest first and respects the limit', () => {
    const list = recentEntries(
      [
        entry('old', '2026-01-05'),
        entry('draft', '2026-12-01', 'draft'),
        entry('new', '2026-11-02'),
        entry('mid', '2026-06-01'),
      ],
      2,
    )
    expect(list.map((e) => e.id)).toEqual(['new', 'mid'])
  })

  it('measures an entry by its total debits', () => {
    expect(entryAmount(entry('x', '2026-01-01'))).toBe(70)
  })
})
