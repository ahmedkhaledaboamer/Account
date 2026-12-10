import {
  AccountingError,
  documentTotals,
  installmentIssues,
  issue,
  type AccountingIssue,
} from '@/domain/accounting'
import { todayISO, yearOf } from '@/lib/dates'
import { createId } from '@/lib/utils'
import { NotFoundError, read, reserveNumber, simulate, write, type DbState } from '@/mocks'
import type { Id, Quote, QuoteStatus } from '@/types'
import type { QuoteDisplayStatus, QuoteInput, QuoteSummary } from '../types'
import type { QuotesRepository } from './quotes-repository'
import { L } from '@/lib/i18n'

function find(db: DbState, id: Id): Quote {
  const q = db.quotes.find((x) => x.id === id)
  if (!q) throw new NotFoundError(L('عرض السعر', 'Quote'))
  return q
}

function summarize(q: Quote): QuoteSummary {
  let displayStatus: QuoteDisplayStatus = q.status
  if (q.status === 'accepted' && q.invoiceId) displayStatus = 'invoiced'
  else if ((q.status === 'sent' || q.status === 'draft') && q.validUntil < todayISO())
    displayStatus = 'expired'
  return { ...q, totals: documentTotals(q.lines, q.vat), displayStatus }
}

function validate(db: DbState, input: QuoteInput) {
  const issues: AccountingIssue[] = []
  if (!db.clients.some((c) => c.id === input.clientId))
    issues.push(issue('DIMENSION_NOT_FOUND', L('الموكل غير موجود', 'Client not found')))
  if (input.caseId && !db.cases.some((k) => k.id === input.caseId && k.clientId === input.clientId))
    issues.push(
      issue(
        'DIMENSION_NOT_FOUND',
        L('القضية لا تخص الموكل المختار', "The case doesn't belong to the selected client"),
      ),
    )
  if (input.validUntil < input.date)
    issues.push(
      issue(
        'INVALID_DATE',
        L('تاريخ انتهاء الصلاحية قبل تاريخ العرض', 'The expiry date is before the quote date'),
      ),
    )
  if (input.lines.length === 0)
    issues.push(issue('TOO_FEW_LINES', L('أضف بندًا واحدًا على الأقل', 'Add at least one line')))
  issues.push(
    ...installmentIssues(input.installments, documentTotals(input.lines, input.vat).total),
  )
  if (issues.length) throw new AccountingError(issues)
}

function fields(input: QuoteInput) {
  return {
    clientId: input.clientId,
    ...(input.caseId ? { caseId: input.caseId } : {}),
    ...(input.caseType ? { caseType: input.caseType } : {}),
    title: input.title.trim(),
    date: input.date,
    validUntil: input.validUntil,
    lines: input.lines.map((l) => ({
      ...l,
      id: l.id ?? createId('ql'),
      description: l.description.trim(),
    })),
    vat: input.vat,
    installments: input.installments,
    ...(input.terms?.trim() ? { terms: input.terms.trim() } : {}),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
  }
}

/** Allowed manual transitions (conversion to invoice is separate). */
const TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
  draft: ['sent', 'accepted', 'rejected'],
  sent: ['accepted', 'rejected', 'draft'],
  accepted: ['sent'],
  rejected: ['sent'],
}

export function createMockQuotesRepository(): QuotesRepository {
  return {
    list: (filter = {}) =>
      simulate(() =>
        read((db) =>
          db.quotes
            .filter((q) => !filter.clientId || q.clientId === filter.clientId)
            .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number))
            .map(summarize),
        ),
      ),

    get: (id) => simulate(() => read((db) => summarize(find(db, id)))),

    create: (input) =>
      simulate(() =>
        write((db) => {
          validate(db, input)
          const now = new Date().toISOString()
          const q: Quote = {
            id: createId('quo'),
            number: reserveNumber(db, 'quote', yearOf(input.date)),
            ...fields(input),
            status: 'draft',
            createdAt: now,
            updatedAt: now,
          }
          db.quotes.push(q)
          return summarize(q)
        }),
      ),

    update: (id, input) =>
      simulate(() =>
        write((db) => {
          const q = find(db, id)
          if (q.status !== 'draft' && q.status !== 'sent')
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L(
                  'لا يمكن تعديل عرض مقبول أو مرفوض',
                  "An accepted or rejected quote can't be edited",
                ),
              ),
            ])
          validate(db, input)
          const updated: Quote = {
            id,
            number: q.number,
            ...fields(input),
            status: q.status,
            createdAt: q.createdAt,
            updatedAt: new Date().toISOString(),
          }
          db.quotes[db.quotes.indexOf(q)] = updated
          return summarize(updated)
        }),
      ),

    setStatus: (id, status) =>
      simulate(() =>
        write((db) => {
          const q = find(db, id)
          if (q.invoiceId)
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L(
                  'تم تحويل العرض إلى فاتورة — لا يمكن تغيير حالته',
                  "The quote has been converted to an invoice — its status can't change",
                ),
              ),
            ])
          if (!TRANSITIONS[q.status].includes(status))
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L('لا يمكن الانتقال إلى هذه الحالة', "Can't move to this status"),
              ),
            ])
          q.status = status
          q.updatedAt = new Date().toISOString()
          return summarize(q)
        }),
      ),

    remove: (id) =>
      simulate(() =>
        write((db) => {
          const q = find(db, id)
          if (q.status !== 'draft')
            throw new AccountingError([
              issue('INVALID_STATUS', L('يمكن حذف المسودات فقط', 'Only drafts can be deleted')),
            ])
          db.quotes = db.quotes.filter((x) => x.id !== id)
        }),
      ),
  }
}
