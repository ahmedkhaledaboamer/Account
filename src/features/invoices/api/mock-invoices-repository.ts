import {
  AccountingError,
  documentTotals,
  invoiceJournalLines,
  invoicePaymentState,
  issue,
} from '@/domain/accounting'
import { addDaysISO, isOverdue, todayISO, yearOf } from '@/lib/dates'
import { fils, sum } from '@/lib/money'
import { createId } from '@/lib/utils'
import {
  clientName,
  NotFoundError,
  postGenerated,
  read,
  reserveNumber,
  reverseInDb,
  simulate,
  write,
  type DbState,
} from '@/mocks'
import type { Id, Invoice } from '@/types'
import type { InvoiceDetail, InvoiceDisplayStatus, InvoiceInput, InvoiceSummary } from '../types'
import type { InvoicesRepository } from './invoices-repository'
import { getLang, L, t } from '@/lib/i18n'

function find(db: DbState, id: Id): Invoice {
  const inv = db.invoices.find((i) => i.id === id)
  if (!inv) throw new NotFoundError(L('الفاتورة', 'Invoice'))
  return inv
}

function paymentsOf(db: DbState, invoiceId: Id) {
  return db.receipts
    .filter((r) => r.status === 'posted')
    .flatMap((r) =>
      r.allocations
        .filter((a) => a.invoiceId === invoiceId)
        .map((a) => ({ receiptId: r.id, receiptNumber: r.number, date: r.date, amount: a.amount })),
    )
}

export function summarize(db: DbState, inv: Invoice): InvoiceSummary {
  const totals = documentTotals(inv.lines, inv.vat)
  const paid = sum(paymentsOf(db, inv.id).map((p) => p.amount))
  const balance = fils(totals.total - paid)
  const paymentState = invoicePaymentState(totals.total, paid)
  let displayStatus: InvoiceDisplayStatus
  if (inv.status === 'draft') displayStatus = 'draft'
  else if (inv.status === 'cancelled') displayStatus = 'cancelled'
  else if (paymentState === 'paid') displayStatus = 'paid'
  else if (isOverdue(inv.dueDate, todayISO())) displayStatus = 'overdue'
  else displayStatus = paymentState === 'partial' ? 'partial' : 'unpaid'
  return { ...inv, totals, paid, balance, paymentState, displayStatus }
}

function validateInput(db: DbState, input: InvoiceInput) {
  const issues = []
  const client = db.clients.find((c) => c.id === input.clientId)
  if (!client) issues.push(issue('DIMENSION_NOT_FOUND', L('الموكل غير موجود', 'Client not found')))
  if (input.caseId && !db.cases.some((k) => k.id === input.caseId && k.clientId === input.clientId))
    issues.push(
      issue(
        'DIMENSION_NOT_FOUND',
        L('القضية لا تخص الموكل المختار', "The case doesn't belong to the selected client"),
      ),
    )
  if (input.dueDate < input.date)
    issues.push(
      issue(
        'INVALID_DATE',
        L('تاريخ الاستحقاق قبل تاريخ الفاتورة', 'The due date is before the invoice date'),
      ),
    )
  if (input.lines.length === 0)
    issues.push(issue('TOO_FEW_LINES', L('أضف بندًا واحدًا على الأقل', 'Add at least one line')))
  if (issues.length) throw new AccountingError(issues)
}

function toInvoiceFields(input: InvoiceInput) {
  return {
    clientId: input.clientId,
    ...(input.caseId ? { caseId: input.caseId } : {}),
    ...(input.subject?.trim() ? { subject: input.subject.trim() } : {}),
    date: input.date,
    dueDate: input.dueDate,
    lines: input.lines.map((l) => ({
      id: l.id ?? createId('il'),
      description: l.description.trim(),
      amount: l.amount,
      revenueAccountId: l.revenueAccountId,
    })),
    vat: input.vat,
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
  }
}

function assertDraft(inv: Invoice) {
  if (inv.status !== 'draft')
    throw new AccountingError([
      issue(
        'INVALID_STATUS',
        L(
          'لا يمكن تعديل فاتورة صادرة — ألغِها وأصدر فاتورة جديدة',
          "An issued invoice can't be edited — cancel it and issue a new one",
        ),
      ),
    ])
}

const byNewest = (a: Invoice, b: Invoice) =>
  b.date.localeCompare(a.date) || (b.number ?? '￿').localeCompare(a.number ?? '￿')

export function createMockInvoicesRepository(): InvoicesRepository {
  return {
    list: (filter = {}) =>
      simulate(() =>
        read((db) =>
          db.invoices
            .filter(
              (i) =>
                (!filter.clientId || i.clientId === filter.clientId) &&
                (!filter.caseId || i.caseId === filter.caseId),
            )
            .sort(byNewest)
            .map((i) => summarize(db, i)),
        ),
      ),

    openForClient: (clientId) =>
      simulate(() =>
        read((db) =>
          db.invoices
            .filter((i) => i.clientId === clientId && i.status === 'issued')
            .map((i) => summarize(db, i))
            .filter((i) => i.balance > 0)
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
        ),
      ),

    get: (id) =>
      simulate(() =>
        read((db): InvoiceDetail => ({
          ...summarize(db, find(db, id)),
          payments: paymentsOf(db, id),
        })),
      ),

    createDraft: (input) =>
      simulate(() =>
        write((db) => {
          validateInput(db, input)
          const now = new Date().toISOString()
          const inv: Invoice = {
            id: createId('inv'),
            number: null,
            ...toInvoiceFields(input),
            status: 'draft',
            createdAt: now,
            updatedAt: now,
          }
          db.invoices.push(inv)
          return summarize(db, inv)
        }),
      ),

    updateDraft: (id, input) =>
      simulate(() =>
        write((db) => {
          const inv = find(db, id)
          assertDraft(inv)
          validateInput(db, input)
          const updated: Invoice = {
            id,
            number: null,
            ...(inv.quoteId ? { quoteId: inv.quoteId } : {}),
            ...toInvoiceFields(input),
            status: 'draft',
            createdAt: inv.createdAt,
            updatedAt: new Date().toISOString(),
          }
          db.invoices[db.invoices.indexOf(inv)] = updated
          return summarize(db, updated)
        }),
      ),

    deleteDraft: (id) =>
      simulate(() =>
        write((db) => {
          const inv = find(db, id)
          assertDraft(inv)
          db.invoices = db.invoices.filter((i) => i.id !== id)
          for (const q of db.quotes) if (q.invoiceId === id) delete q.invoiceId
        }),
      ),

    issue: (id) =>
      simulate(() =>
        write((db) => {
          const inv = find(db, id)
          assertDraft(inv)
          const lines = invoiceJournalLines({ ...inv, lang: getLang() }, db.accounts)
          // Number reserved after validation, inside the same atomic write.
          const number = reserveNumber(db, 'invoice', yearOf(inv.date))
          const entry = postGenerated(db, {
            date: inv.date,
            memo: t(
              `فاتورة ${number} — ${clientName(db, inv.clientId)}`,
              `Invoice ${number} — ${clientName(db, inv.clientId)}`,
            ),
            source: { type: 'invoice', id: inv.id, number },
            lines,
          })
          Object.assign(inv, {
            number,
            status: 'issued',
            journalEntryId: entry.id,
            issuedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
          return summarize(db, inv)
        }),
      ),

    createFromQuote: (quoteId) =>
      simulate(() =>
        write((db) => {
          const quote = db.quotes.find((q) => q.id === quoteId)
          if (!quote) throw new NotFoundError(L('عرض السعر', 'Quote'))
          if (quote.status !== 'accepted')
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L(
                  'يمكن تحويل عرض السعر المقبول فقط إلى فاتورة',
                  'Only an accepted quote can be converted to an invoice',
                ),
              ),
            ])
          if (quote.invoiceId)
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L(
                  'تم تحويل هذا العرض إلى فاتورة من قبل',
                  'This quote has already been converted to an invoice',
                ),
              ),
            ])
          const now = new Date().toISOString()
          const date = todayISO()
          const inv: Invoice = {
            id: createId('inv'),
            number: null,
            clientId: quote.clientId,
            ...(quote.caseId ? { caseId: quote.caseId } : {}),
            quoteId: quote.id,
            subject: quote.title,
            date,
            dueDate:
              quote.installments[0]?.dueDate && quote.installments[0].dueDate >= date
                ? quote.installments[0].dueDate
                : addDaysISO(date, 30),
            lines: quote.lines.map((l) => ({ ...l, id: createId('il') })),
            vat: quote.vat,
            notes: t(`صادرة بموجب عرض السعر ${quote.number}`, `Issued from quote ${quote.number}`),
            status: 'draft',
            createdAt: now,
            updatedAt: now,
          }
          db.invoices.push(inv)
          quote.invoiceId = inv.id
          quote.updatedAt = now
          return summarize(db, inv)
        }),
      ),

    cancel: (id, input) =>
      simulate(() =>
        write((db) => {
          const inv = find(db, id)
          if (inv.status !== 'issued' || !inv.journalEntryId)
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L('يمكن إلغاء الفواتير الصادرة فقط', 'Only issued invoices can be cancelled'),
              ),
            ])
          if (paymentsOf(db, id).length)
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L(
                  'على الفاتورة دفعات مسجلة — ألغِ سندات القبض المرتبطة أولًا',
                  'The invoice has payments recorded — cancel the linked receipt vouchers first',
                ),
              ),
            ])
          if (input.date < inv.date)
            throw new AccountingError([
              issue(
                'INVALID_DATE',
                L(
                  'تاريخ الإلغاء قبل تاريخ الفاتورة',
                  'The cancellation date is before the invoice date',
                ),
              ),
            ])
          const { reversal } = reverseInDb(db, inv.journalEntryId, {
            date: input.date,
            memo: t(
              `إلغاء الفاتورة ${inv.number ?? ''} — ${input.reason}`,
              `Cancellation of invoice ${inv.number ?? ''} — ${input.reason}`,
            ),
          })
          Object.assign(inv, {
            status: 'cancelled',
            cancelledAt: new Date().toISOString(),
            cancelReason: input.reason,
            reversalEntryId: reversal.id,
            updatedAt: new Date().toISOString(),
          })
          return summarize(db, inv)
        }),
      ),
  }
}
