import {
  AccountingError,
  documentTotals,
  issue,
  receiptJournalLines,
  type AccountingIssue,
} from '@/domain/accounting'
import { yearOf } from '@/lib/dates'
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
import type { Id, Receipt } from '@/types'
import type { ReceiptDetail, ReceiptInput } from '../types'
import type { ReceiptsRepository } from './receipts-repository'
import { getLang, L, t } from '@/lib/i18n'

function find(db: DbState, id: Id): Receipt {
  const r = db.receipts.find((x) => x.id === id)
  if (!r) throw new NotFoundError(L('سند القبض', 'Receipt voucher'))
  return r
}

/** Open balance of an invoice from posted receipts (excluding one receipt, if given). */
function invoiceBalance(db: DbState, invoiceId: Id): number {
  const inv = db.invoices.find((i) => i.id === invoiceId)
  if (!inv) return 0
  const paid = db.receipts
    .filter((r) => r.status === 'posted')
    .flatMap((r) => r.allocations)
    .filter((a) => a.invoiceId === invoiceId)
    .reduce((s, a) => s + a.amount, 0)
  return documentTotals(inv.lines, inv.vat).total - paid
}

function validateAllocations(db: DbState, input: ReceiptInput) {
  const issues: AccountingIssue[] = []
  if (!db.clients.some((c) => c.id === input.clientId))
    issues.push(issue('DIMENSION_NOT_FOUND', L('الموكل غير موجود', 'Client not found')))
  for (const a of input.allocations) {
    const inv = db.invoices.find((i) => i.id === a.invoiceId)
    if (!inv || inv.status !== 'issued' || inv.clientId !== input.clientId) {
      issues.push(
        issue(
          'DIMENSION_NOT_FOUND',
          L(
            'فاتورة غير صالحة للتخصيص (غير صادرة أو لموكل آخر)',
            "Invoice can't be allocated (not issued, or belongs to another client)",
          ),
        ),
      )
      continue
    }
    if (a.amount > invoiceBalance(db, inv.id))
      issues.push(
        issue(
          'ALLOCATION_EXCEEDS_BALANCE',
          L(
            `المبلغ المخصص للفاتورة ${inv.number ?? ''} أكبر من رصيدها المتبقي`,
            `The amount allocated to invoice ${inv.number ?? ''} exceeds its balance due`,
          ),
        ),
      )
  }
  if (new Set(input.allocations.map((a) => a.invoiceId)).size !== input.allocations.length)
    issues.push(
      issue(
        'DIMENSION_NOT_FOUND',
        L('الفاتورة مكررة في التخصيص', 'The same invoice appears twice in the allocation'),
      ),
    )
  if (issues.length) throw new AccountingError(issues)
}

export function createMockReceiptsRepository(): ReceiptsRepository {
  return {
    list: (filter = {}) =>
      simulate(() =>
        read((db) =>
          db.receipts
            .filter((r) => !filter.clientId || r.clientId === filter.clientId)
            .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)),
        ),
      ),

    get: (id) =>
      simulate(() =>
        read((db): ReceiptDetail => {
          const r = find(db, id)
          return {
            ...r,
            allocationsView: r.allocations.map((a) => ({
              ...a,
              invoiceNumber: db.invoices.find((i) => i.id === a.invoiceId)?.number ?? '—',
            })),
            onAccount: fils(r.amount - sum(r.allocations.map((a) => a.amount))),
          }
        }),
      ),

    create: (input) =>
      simulate(() =>
        write((db) => {
          const allocations =
            input.purpose === 'fees' ? input.allocations.filter((a) => a.amount > 0) : []
          validateAllocations(db, { ...input, allocations })
          const withCases = allocations.map((a) => {
            const caseId = db.invoices.find((i) => i.id === a.invoiceId)?.caseId
            return { ...a, ...(caseId ? { caseId } : {}) }
          })
          const lines = receiptJournalLines(
            {
              purpose: input.purpose,
              clientId: input.clientId,
              ...(input.caseId ? { caseId: input.caseId } : {}),
              amount: input.amount,
              depositAccountId: input.depositAccountId,
              allocations: withCases,
              lang: getLang(),
            },
            db.accounts,
          )
          const number = reserveNumber(db, 'receipt', yearOf(input.date))
          const id = createId('rcv')
          const entry = postGenerated(db, {
            date: input.date,
            memo:
              input.memo?.trim() ||
              t(
                `سند قبض ${number} — ${input.purpose === 'trust' ? 'إيداع أمانة' : 'أتعاب'} من ${clientName(db, input.clientId)}`,
                `Receipt voucher ${number} — ${input.purpose === 'trust' ? 'trust deposit' : 'fees'} from ${clientName(db, input.clientId)}`,
              ),
            ...(input.reference ? { reference: input.reference } : {}),
            source: { type: 'receipt', id, number },
            lines,
          })
          const now = new Date().toISOString()
          const receipt: Receipt = {
            id,
            number,
            date: input.date,
            purpose: input.purpose,
            clientId: input.clientId,
            ...(input.caseId ? { caseId: input.caseId } : {}),
            amount: input.amount,
            method: input.method,
            depositAccountId: input.depositAccountId,
            ...(input.method === 'cheque' && input.cheque ? { cheque: input.cheque } : {}),
            ...(input.reference?.trim() ? { reference: input.reference.trim() } : {}),
            ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
            allocations: withCases,
            status: 'posted',
            journalEntryId: entry.id,
            createdAt: now,
            updatedAt: now,
          }
          db.receipts.push(receipt)
          return receipt
        }),
      ),

    cancel: (id, input) =>
      simulate(() =>
        write((db) => {
          const r = find(db, id)
          if (r.status !== 'posted')
            throw new AccountingError([
              issue('INVALID_STATUS', L('السند ملغى بالفعل', 'The voucher is already cancelled')),
            ])
          if (input.date < r.date)
            throw new AccountingError([
              issue(
                'INVALID_DATE',
                L(
                  'تاريخ الإلغاء قبل تاريخ السند',
                  'The cancellation date is before the voucher date',
                ),
              ),
            ])
          // Reversing a trust deposit is refused if the money was already spent (trust rule).
          const { reversal } = reverseInDb(db, r.journalEntryId, {
            date: input.date,
            memo: t(
              `إلغاء سند القبض ${r.number} — ${input.reason}`,
              `Cancellation of receipt voucher ${r.number} — ${input.reason}`,
            ),
          })
          Object.assign(r, {
            status: 'cancelled',
            cancelledAt: new Date().toISOString(),
            cancelReason: input.reason,
            reversalEntryId: reversal.id,
            updatedAt: new Date().toISOString(),
          })
          return r
        }),
      ),
  }
}
