import { buildTrustLines, postedEntries, type JournalEntry } from '@/domain/accounting'
import { yearOf } from '@/lib/dates'
import { createId } from '@/lib/utils'
import { clientName, postInDb, reserveNumber, simulate, write } from '@/mocks'
import { TRUST_KIND_COPY } from '../types'
import type { TrustRepository } from './trust-repository'
import { t } from '@/lib/i18n'

export function createMockTrustRepository(): TrustRepository {
  return {
    record: (input) =>
      simulate(() =>
        write((db) => {
          const lines = buildTrustLines(
            {
              kind: input.kind,
              clientId: input.clientId,
              amount: input.amount,
              trustAccountId: input.trustAccountId,
              ...(input.caseId ? { caseId: input.caseId } : {}),
              ...(input.firmAccountId ? { firmAccountId: input.firmAccountId } : {}),
            },
            db.accounts,
            postedEntries(db.journalEntries),
          )
          const now = new Date().toISOString()
          const memo =
            input.memo?.trim() ||
            `${t(TRUST_KIND_COPY[input.kind].defaultMemo)} — ${clientName(db, input.clientId)}`
          const draft: JournalEntry = {
            id: createId('je'),
            number: null,
            date: input.date,
            memo,
            ...(input.reference?.trim() ? { reference: input.reference.trim() } : {}),
            status: 'draft',
            source: { type: 'trust' },
            lines: lines.map((l) => ({ ...l, id: createId('jl') })),
            createdAt: now,
            updatedAt: now,
          }
          const posted = postInDb(db, draft)
          posted.source = {
            type: 'trust',
            id: posted.id,
            number: reserveNumber(db, 'trust', yearOf(input.date)),
          }
          db.journalEntries.push(posted)
          return posted
        }),
      ),
  }
}
