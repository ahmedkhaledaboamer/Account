import { AccountingError, issue, paymentJournalLines } from '@/domain/accounting'
import { yearOf } from '@/lib/dates'
import { createId } from '@/lib/utils'
import {
  NotFoundError,
  postGenerated,
  read,
  reserveNumber,
  reverseInDb,
  simulate,
  write,
  type DbState,
} from '@/mocks'
import type { Id, PaymentVoucher } from '@/types'
import { PAYMENT_KIND_COPY } from '../types'
import type { PaymentsRepository } from './payments-repository'
import { getLang, L, t } from '@/lib/i18n'

function find(db: DbState, id: Id): PaymentVoucher {
  const p = db.payments.find((x) => x.id === id)
  if (!p) throw new NotFoundError(L('سند الصرف', 'Payment voucher'))
  return p
}

export function createMockPaymentsRepository(): PaymentsRepository {
  return {
    list: (filter = {}) =>
      simulate(() =>
        read((db) =>
          db.payments
            .filter((p) => !filter.clientId || p.clientId === filter.clientId)
            .sort((a, b) => b.date.localeCompare(a.date) || b.number.localeCompare(a.number)),
        ),
      ),

    get: (id) => simulate(() => read((db) => find(db, id))),

    create: (input) =>
      simulate(() =>
        write((db) => {
          if (
            input.caseId &&
            input.clientId &&
            !db.cases.some((k) => k.id === input.caseId && k.clientId === input.clientId)
          )
            throw new AccountingError([
              issue(
                'DIMENSION_NOT_FOUND',
                L('القضية لا تخص الموكل المختار', "The case doesn't belong to the selected client"),
              ),
            ])
          const partnerId =
            input.kind === 'partner_drawing'
              ? db.partners.find((p) => p.accountId === input.debitAccountId)?.id
              : undefined
          const lines = paymentJournalLines(
            {
              kind: input.kind,
              amount: input.amount,
              payFromAccountId: input.payFromAccountId,
              ...(input.debitAccountId ? { debitAccountId: input.debitAccountId } : {}),
              ...(input.vatAmount ? { vatAmount: input.vatAmount } : {}),
              ...(input.clientId ? { clientId: input.clientId } : {}),
              ...(input.caseId ? { caseId: input.caseId } : {}),
              ...(partnerId ? { partnerId } : {}),
              ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
              lang: getLang(),
            },
            db.accounts,
          )
          const number = reserveNumber(db, 'payment', yearOf(input.date))
          const id = createId('pay')
          // postGenerated enforces the trust overdraft rule for trust kinds.
          const entry = postGenerated(db, {
            date: input.date,
            memo: t(
              `سند صرف ${number} — ${t(PAYMENT_KIND_COPY[input.kind].label)} — ${input.payee.trim()}`,
              `Payment voucher ${number} — ${t(PAYMENT_KIND_COPY[input.kind].label)} — ${input.payee.trim()}`,
            ),
            ...(input.reference?.trim() ? { reference: input.reference.trim() } : {}),
            source: { type: 'payment', id, number },
            lines,
          })
          const now = new Date().toISOString()
          const voucher: PaymentVoucher = {
            id,
            number,
            date: input.date,
            kind: input.kind,
            payee: input.payee.trim(),
            amount: input.amount,
            method: input.method,
            payFromAccountId: input.payFromAccountId,
            ...(input.debitAccountId ? { debitAccountId: input.debitAccountId } : {}),
            ...(input.vatAmount ? { vatAmount: input.vatAmount } : {}),
            ...(input.clientId ? { clientId: input.clientId } : {}),
            ...(input.caseId ? { caseId: input.caseId } : {}),
            ...(partnerId ? { partnerId } : {}),
            ...(input.method === 'cheque' && input.cheque ? { cheque: input.cheque } : {}),
            ...(input.reference?.trim() ? { reference: input.reference.trim() } : {}),
            ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
            status: 'posted',
            journalEntryId: entry.id,
            createdAt: now,
            updatedAt: now,
          }
          db.payments.push(voucher)
          return voucher
        }),
      ),

    cancel: (id, input) =>
      simulate(() =>
        write((db) => {
          const p = find(db, id)
          if (p.status !== 'posted')
            throw new AccountingError([
              issue('INVALID_STATUS', L('السند ملغى بالفعل', 'The voucher is already cancelled')),
            ])
          if (input.date < p.date)
            throw new AccountingError([
              issue(
                'INVALID_DATE',
                L(
                  'تاريخ الإلغاء قبل تاريخ السند',
                  'The cancellation date is before the voucher date',
                ),
              ),
            ])
          const { reversal } = reverseInDb(db, p.journalEntryId, {
            date: input.date,
            memo: t(
              `إلغاء سند الصرف ${p.number} — ${input.reason}`,
              `Cancellation of payment voucher ${p.number} — ${input.reason}`,
            ),
          })
          Object.assign(p, {
            status: 'cancelled',
            cancelledAt: new Date().toISOString(),
            cancelReason: input.reason,
            reversalEntryId: reversal.id,
            updatedAt: new Date().toISOString(),
          })
          return p
        }),
      ),
  }
}
