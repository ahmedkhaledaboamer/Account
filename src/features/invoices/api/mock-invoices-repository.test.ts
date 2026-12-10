import { beforeEach, describe, expect, it } from 'vitest'
import { AccountingError, clientSummaries, entryTotals } from '@/domain/accounting'
import { fromDirhams } from '@/lib/money'
import { read, resetDb, SEED_IDS, write } from '@/mocks'
import { createMockInvoicesRepository } from './mock-invoices-repository'

const invoices = createMockInvoicesRepository()
const C = SEED_IDS.clients
const D = SEED_IDS.documents
const receivableOf = (clientId: string) =>
  read((db) => clientSummaries(db.accounts, db.journalEntries).get(clientId)?.receivable ?? 0)
const entry = (id: string) => read((db) => db.journalEntries.find((e) => e.id === id))
const failsWith = (code: string) => (e: unknown) =>
  e instanceof AccountingError && e.issues[0]?.code === code

const draftInput = {
  clientId: C.mariamSaeed,
  caseId: SEED_IDS.cases.mariamFamily,
  date: '2026-12-08',
  dueDate: '2026-12-22',
  lines: [
    { description: 'أتعاب دعوى حضانة', amount: fromDirhams(8_000), revenueAccountId: 'acc_4104' },
  ],
  vat: { enabled: true, rateBp: 500 },
}

describe('mock invoices repository', () => {
  beforeEach(() => resetDb())

  it('keeps a draft unnumbered and without a journal entry until issued', async () => {
    const draft = await invoices.createDraft(draftInput)
    expect(draft.number).toBeNull()
    expect(draft.journalEntryId).toBeUndefined()
    expect(receivableOf(C.mariamSaeed)).toBe(0)
  })

  it('issues with the next yearly number and posts Dr receivables / Cr revenue + VAT', async () => {
    const draft = await invoices.createDraft(draftInput)
    const issued = await invoices.issue(draft.id)
    expect(issued.number).toBe('INV-2026-0003')
    expect(issued.totals).toMatchObject({
      subtotal: fromDirhams(8_000),
      vat: fromDirhams(400),
      total: fromDirhams(8_400),
    })
    const je = entry(issued.journalEntryId ?? '')
    expect(je?.status).toBe('posted')
    expect(je?.source).toMatchObject({ type: 'invoice', id: issued.id, number: 'INV-2026-0003' })
    expect(entryTotals(je?.lines ?? []).isBalanced).toBe(true)
    expect(receivableOf(C.mariamSaeed)).toBe(fromDirhams(8_400))
  })

  it('refuses to cancel an invoice that already has receipts against it', async () => {
    await expect(
      invoices.cancel(D.invoiceNour, { date: '2026-12-08', reason: 'خطأ' }),
    ).rejects.toSatisfy(failsWith('INVALID_STATUS'))
  })

  it('cancels an unpaid invoice by reversing its entry, clearing the receivable', async () => {
    const before = receivableOf(C.ahmedKhalid)
    const cancelled = await invoices.cancel(D.invoiceAhmed, {
      date: '2026-12-08',
      reason: 'إعادة إصدار',
    })
    expect(cancelled.status).toBe('cancelled')
    expect(receivableOf(C.ahmedKhalid)).toBe(before - fromDirhams(15_750))
    expect(entry(D.invoiceAhmedJe)?.reversedById).toBe(cancelled.reversalEntryId)
  })

  it('converts only an accepted quote, once, copying its lines and linking back', async () => {
    await expect(invoices.createFromQuote(D.quoteUfuq)).rejects.toBeInstanceOf(AccountingError)
    write((db) => {
      const q = db.quotes.find((x) => x.id === D.quoteUfuq)
      if (q) q.status = 'accepted'
    })
    const inv = await invoices.createFromQuote(D.quoteUfuq)
    expect(inv.status).toBe('draft')
    expect(inv.quoteId).toBe(D.quoteUfuq)
    expect(inv.totals.total).toBe(fromDirhams(12_600))
    expect(read((db) => db.quotes.find((q) => q.id === D.quoteUfuq)?.invoiceId)).toBe(inv.id)
    await expect(invoices.createFromQuote(D.quoteUfuq)).rejects.toBeInstanceOf(AccountingError)
  })
})
