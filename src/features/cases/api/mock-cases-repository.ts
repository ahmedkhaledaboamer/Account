import { AccountingError, entriesFor, issue, type AccountingIssue } from '@/domain/accounting'
import { yearOf } from '@/lib/dates'
import { createId } from '@/lib/utils'
import { NotFoundError, read, reserveNumber, simulate, write, type DbState } from '@/mocks'
import type { Id } from '@/types'
import type { Case, CaseInput } from '../types'
import type { CasesRepository } from './cases-repository'
import { L } from '@/lib/i18n'

function find(db: DbState, id: Id): Case {
  const found = db.cases.find((k) => k.id === id)
  if (!found) throw new NotFoundError(L('القضية', 'Case'))
  return found
}

function clean(input: CaseInput): CaseInput {
  const out: CaseInput = {
    clientId: input.clientId,
    title: input.title.trim(),
    type: input.type,
    stage: input.stage,
    status: input.status,
    openedAt: input.openedAt,
  }
  for (const key of ['court', 'courtCaseNo', 'opponent', 'notes'] as const) {
    const value = input[key]?.trim()
    if (value) out[key] = value
  }
  if (input.closedAt) out.closedAt = input.closedAt
  if (input.agreedFee) out.agreedFee = input.agreedFee
  return out
}

function validate(db: DbState, input: CaseInput, existing?: Case) {
  const issues: AccountingIssue[] = []
  const client = db.clients.find((c) => c.id === input.clientId)
  if (!client) issues.push(issue('DIMENSION_NOT_FOUND', L('الموكل غير موجود', 'Client not found')))
  else if (!client.isActive && client.id !== existing?.clientId)
    issues.push(
      issue(
        'ACCOUNT_INACTIVE',
        L('لا يمكن فتح قضية لموكل موقوف', "Can't open a case for an inactive client"),
      ),
    )
  if (
    existing &&
    existing.clientId !== input.clientId &&
    entriesFor(db.journalEntries, 'caseId', existing.id).length
  )
    issues.push(
      issue(
        'HAS_BALANCE',
        L(
          'لا يمكن تغيير موكل قضية عليها قيود مالية',
          "Can't change the client of a case that has financial entries",
        ),
      ),
    )
  if (input.closedAt && input.closedAt < input.openedAt)
    issues.push(
      issue(
        'INVALID_DATE',
        L('تاريخ الإغلاق قبل تاريخ الفتح', 'The closing date is before the opening date'),
      ),
    )
  if (issues.length) throw new AccountingError(issues)
}

const byNewest = (a: Case, b: Case) =>
  b.openedAt.localeCompare(a.openedAt) || b.fileNo.localeCompare(a.fileNo)

export function createMockCasesRepository(): CasesRepository {
  return {
    list: (filter = {}) =>
      simulate(() =>
        read((db) =>
          db.cases.filter((k) => !filter.clientId || k.clientId === filter.clientId).sort(byNewest),
        ),
      ),

    get: (id) => simulate(() => read((db) => find(db, id))),

    create: (input) =>
      simulate(() =>
        write((db) => {
          const data = clean(input)
          validate(db, data)
          const now = new Date().toISOString()
          const created: Case = {
            ...data,
            id: createId('cs'),
            fileNo: reserveNumber(db, 'case', yearOf(data.openedAt)),
            createdAt: now,
            updatedAt: now,
          }
          db.cases.push(created)
          return created
        }),
      ),

    update: (id, input) =>
      simulate(() =>
        write((db) => {
          const existing = find(db, id)
          const data = clean(input)
          validate(db, data, existing)
          const updated: Case = {
            ...data,
            id,
            fileNo: existing.fileNo,
            createdAt: existing.createdAt,
            updatedAt: new Date().toISOString(),
          }
          db.cases[db.cases.indexOf(existing)] = updated
          return updated
        }),
      ),
  }
}
