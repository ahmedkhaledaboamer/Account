import { AccountingError, clientSummaries, issue, type AccountingIssue } from '@/domain/accounting'
import { formatMoney } from '@/lib/money'
import { normalizeArabic } from '@/lib/format'
import { createId } from '@/lib/utils'
import { NotFoundError, read, reserveCode, simulate, write, type DbState } from '@/mocks'
import type { Id } from '@/types'
import type { Client, ClientInput } from '../types'
import type { ClientsRepository } from './clients-repository'
import { L } from '@/lib/i18n'

function find(db: DbState, id: Id): Client {
  const client = db.clients.find((c) => c.id === id)
  if (!client) throw new NotFoundError(L('الموكل', 'Client'))
  return client
}

/** Optional fields: trimmed, empty → removed. */
function clean(input: ClientInput): ClientInput {
  const out: ClientInput = {
    kind: input.kind,
    name: input.name.trim() || input.nameEn?.trim() || '',
  }
  for (const key of ['nameEn', 'idNumber', 'trn', 'phone', 'email', 'address', 'notes'] as const) {
    const value = input[key]?.trim()
    if (value) out[key] = value
  }
  return out
}

function assertUnique(db: DbState, input: ClientInput, exceptId?: Id) {
  const issues: AccountingIssue[] = []
  const others = db.clients.filter((c) => c.id !== exceptId)
  const name = normalizeArabic(input.name)
  if (others.some((c) => normalizeArabic(c.name) === name))
    issues.push(
      issue(
        'DUPLICATE_CODE',
        L('يوجد موكل مسجل بنفس الاسم', 'A client with the same name already exists'),
      ),
    )
  if (input.idNumber && others.some((c) => c.idNumber === input.idNumber))
    issues.push(
      issue(
        'DUPLICATE_CODE',
        L(
          'رقم الهوية / الرخصة مسجل لموكل آخر',
          'This Emirates ID / licence number belongs to another client',
        ),
      ),
    )
  if (issues.length) throw new AccountingError(issues)
}

export function createMockClientsRepository(): ClientsRepository {
  return {
    list: () =>
      simulate(() => read((db) => db.clients.slice().sort((a, b) => b.code.localeCompare(a.code)))),

    get: (id) => simulate(() => read((db) => find(db, id))),

    create: (input) =>
      simulate(() =>
        write((db) => {
          const data = clean(input)
          assertUnique(db, data)
          const now = new Date().toISOString()
          const client: Client = {
            ...data,
            id: createId('cl'),
            code: reserveCode(db, 'CL'),
            isActive: true,
            createdAt: now,
            updatedAt: now,
          }
          db.clients.push(client)
          return client
        }),
      ),

    update: (id, input) =>
      simulate(() =>
        write((db) => {
          const index = db.clients.findIndex((c) => c.id === id)
          const existing = find(db, id)
          const data = clean(input)
          assertUnique(db, data, id)
          const updated: Client = {
            ...data,
            id,
            code: existing.code,
            isActive: existing.isActive,
            createdAt: existing.createdAt,
            updatedAt: new Date().toISOString(),
          }
          db.clients[index] = updated
          return updated
        }),
      ),

    setActive: (id, active) =>
      simulate(() =>
        write((db) => {
          const client = find(db, id)
          if (!active) {
            const summary = clientSummaries(db.accounts, db.journalEntries).get(id)
            const issues: AccountingIssue[] = []
            if (summary && summary.trust !== 0)
              issues.push(
                issue(
                  'HAS_BALANCE',
                  L(
                    `لا يمكن إيقاف موكل لديه أمانات محفوظة (${formatMoney(summary.trust, { digits: 'latn' })}) — ردّها أو استخدمها أولًا`,
                    `Can't deactivate a client who still holds trust money (${formatMoney(summary.trust, { digits: 'en' })}) — refund or use it first`,
                  ),
                ),
              )
            if (summary && summary.receivable !== 0)
              issues.push(
                issue(
                  'HAS_BALANCE',
                  L(
                    `لا يمكن إيقاف موكل عليه أتعاب مستحقة (${formatMoney(summary.receivable, { digits: 'latn' })})`,
                    `Can't deactivate a client who owes fees (${formatMoney(summary.receivable, { digits: 'en' })})`,
                  ),
                ),
              )
            if (issues.length) throw new AccountingError(issues)
          }
          client.isActive = active
          client.updatedAt = new Date().toISOString()
          return client
        }),
      ),
  }
}
