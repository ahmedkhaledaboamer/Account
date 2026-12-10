import {
  AccountingError,
  deactivationIssues,
  issue,
  totalsByAccount,
  validateAccount,
} from '@/domain/accounting'
import { NotFoundError, read, simulate, write } from '@/mocks'
import { createId } from '@/lib/utils'
import { nowISO } from '@/lib/dates'
import type { AccountsRepository } from './accounts-repository'
import { L } from '@/lib/i18n'

export function createMockAccountsRepository(): AccountsRepository {
  return {
    list: () => simulate(() => read((db) => db.accounts)),

    create: (input) =>
      simulate(() =>
        write((db) => {
          const parent = db.accounts.find((a) => a.id === input.parentId)
          if (!parent) throw new NotFoundError(L('الحساب الأب', 'Parent account'))
          const draft = {
            code: input.code.trim(),
            name: input.name.trim() || input.nameEn?.trim() || '',
            type: parent.type,
            parentId: parent.id,
          }
          const issues = validateAccount(draft, db.accounts)
          // A group that already has postings can't receive children (its balance would vanish).
          if (db.journalEntries.some((e) => e.lines.some((l) => l.accountId === parent.id)))
            issues.push(
              issue(
                'GROUP_HAS_POSTINGS',
                L(
                  'لا يمكن إضافة حساب فرعي لحساب عليه حركات',
                  "Can't add a sub-account to an account that already has transactions",
                ),
              ),
            )
          if (issues.length) throw new AccountingError(issues)
          const now = nowISO()
          const account = {
            id: createId('acc'),
            ...draft,
            isGroup: input.isGroup,
            isActive: true,
            ...(input.nameEn?.trim() ? { nameEn: input.nameEn.trim() } : {}),
            ...(input.description?.trim() ? { description: input.description.trim() } : {}),
            ...(input.descriptionEn?.trim() ? { descriptionEn: input.descriptionEn.trim() } : {}),
            createdAt: now,
            updatedAt: now,
          }
          db.accounts.push(account)
          return account
        }),
      ),

    update: (id, input) =>
      simulate(() =>
        write((db) => {
          const account = db.accounts.find((a) => a.id === id)
          if (!account) throw new NotFoundError(L('الحساب', 'Account'))
          const code = input.code.trim()
          const issues = validateAccount(
            {
              id,
              code,
              name: input.name.trim() || input.nameEn?.trim() || '',
              type: account.type,
              parentId: account.parentId,
            },
            db.accounts,
          )
          if (code !== account.code && db.accounts.some((a) => a.parentId === id))
            issues.push(
              issue(
                'INVALID_CODE',
                L(
                  'لا يمكن تغيير كود حساب له حسابات فرعية',
                  "Can't change the code of an account that has sub-accounts",
                ),
              ),
            )
          if (issues.length) throw new AccountingError(issues)
          account.code = code
          account.name = input.name.trim() || input.nameEn?.trim() || ''
          if (input.nameEn?.trim()) account.nameEn = input.nameEn.trim()
          else delete account.nameEn
          if (input.description?.trim()) account.description = input.description.trim()
          else delete account.description
          if (input.descriptionEn?.trim()) account.descriptionEn = input.descriptionEn.trim()
          else delete account.descriptionEn
          account.updatedAt = nowISO()
          return account
        }),
      ),

    setActive: (id, active) =>
      simulate(() =>
        write((db) => {
          const account = db.accounts.find((a) => a.id === id)
          if (!account) throw new NotFoundError(L('الحساب', 'Account'))
          if (!active) {
            const totals = totalsByAccount(db.journalEntries).get(id)
            const hasBalance = !!totals && totals.debit !== totals.credit
            const issues = deactivationIssues(account, db.accounts, hasBalance)
            if (issues.length) throw new AccountingError(issues)
          } else if (account.parentId) {
            const parent = db.accounts.find((a) => a.id === account.parentId)
            if (parent && !parent.isActive)
              throw new AccountingError([
                issue(
                  'ACCOUNT_INACTIVE',
                  L('فعّل الحساب الأب أولًا', 'Activate the parent account first'),
                ),
              ])
          }
          account.isActive = active
          account.updatedAt = nowISO()
          return account
        }),
      ),
  }
}
