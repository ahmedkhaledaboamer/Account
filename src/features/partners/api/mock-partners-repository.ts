import {
  AccountingError,
  isUnderTag,
  indexAccounts,
  issue,
  netIncome,
  suggestChildCode,
  totalsByAccount,
  type AccountingIssue,
} from '@/domain/accounting'
import { fiscalYearRange, nowISO, todayISO } from '@/lib/dates'
import { fils, percentOf, percentToBasisPoints } from '@/lib/money'
import { normalizeArabic } from '@/lib/format'
import { getLang, L, pickName, t } from '@/lib/i18n'
import { createId } from '@/lib/utils'
import { NotFoundError, postGenerated, read, simulate, write, type DbState } from '@/mocks'
import type { Id, Partner } from '@/types'
import type { PartnerInput, PartnersOverview, PartnerSummary } from '../types'
import type { PartnersRepository } from './partners-repository'

const round2 = (n: number) => Math.round(n * 100) / 100

function find(db: DbState, id: Id): Partner {
  const p = db.partners.find((x) => x.id === id)
  if (!p) throw new NotFoundError(L('الشريك', 'Partner'))
  return p
}

/** Credit-normal balance of an account (positive = owed to the partner). */
function creditBalance(db: DbState, accountId: Id, range?: { from?: string; to?: string }) {
  const totals = totalsByAccount(db.journalEntries, range ? { range } : {}).get(accountId)
  return {
    debit: totals?.debit ?? 0,
    credit: totals?.credit ?? 0,
    net: (totals?.credit ?? 0) - (totals?.debit ?? 0),
  }
}

/** Stored name: the Arabic name, or the English one when only that was entered. */
function partnerName(input: PartnerInput): string {
  return input.name.trim() || input.nameEn?.trim() || ''
}

function validate(db: DbState, input: PartnerInput, selfId?: Id, active = true) {
  const issues: AccountingIssue[] = []
  const name = partnerName(input)
  if (!name) issues.push(issue('INVALID_AMOUNT', L('أدخل اسم الشريك', "Enter the partner's name")))
  if (db.partners.some((p) => p.id !== selfId && normalizeArabic(p.name) === normalizeArabic(name)))
    issues.push(
      issue(
        'INVALID_AMOUNT',
        L('يوجد شريك بنفس الاسم', 'A partner with the same name already exists'),
      ),
    )
  if (!(input.sharePercent >= 0 && input.sharePercent <= 100))
    issues.push(
      issue(
        'INVALID_AMOUNT',
        L('نسبة الشريك بين 0 و100', "The partner's share must be between 0 and 100"),
      ),
    )
  const others = db.partners
    .filter((p) => p.isActive && p.id !== selfId)
    .reduce((s, p) => s + p.sharePercent, 0)
  if (active && round2(others + input.sharePercent) > 100)
    issues.push(
      issue(
        'INVALID_AMOUNT',
        L(
          `مجموع نسب الشركاء يتجاوز 100% (المتاح ${round2(100 - others)}%)`,
          `Partner shares exceed 100% in total (${round2(100 - others)}% available)`,
        ),
      ),
    )
  if (issues.length) throw new AccountingError(issues)
}

export function createMockPartnersRepository(): PartnersRepository {
  return {
    overview: () =>
      simulate(() =>
        read((db): PartnersOverview => {
          const fy = fiscalYearRange(todayISO(), db.settings.fiscalYearStartMonth)
          const net = netIncome(db.accounts, db.journalEntries, fy)
          const byId = indexAccounts(db.accounts)
          const partners: PartnerSummary[] = db.partners.map((p) => {
            const account = byId.get(p.accountId)
            const all = creditBalance(db, p.accountId)
            const year = creditBalance(db, p.accountId, fy)
            return {
              ...p,
              accountCode: account?.code ?? '',
              accountName: account ? pickName(account, getLang()) : '',
              balance: fils(all.net),
              deposits: fils(year.credit),
              drawings: fils(year.debit),
              profitShare: p.isActive
                ? percentOf(net, percentToBasisPoints(p.sharePercent))
                : fils(0),
            }
          })
          partners.sort(
            (a, b) => Number(b.isActive) - Number(a.isActive) || b.sharePercent - a.sharePercent,
          )
          return {
            fiscalYear: fy,
            netIncome: net,
            totalShare: round2(
              db.partners.filter((p) => p.isActive).reduce((s, p) => s + p.sharePercent, 0),
            ),
            partners,
          }
        }),
      ),

    create: (input) =>
      simulate(() =>
        write((db) => {
          validate(db, input)
          const parent = db.accounts.find((a) => a.tag === 'partners_current')
          if (!parent)
            throw new AccountingError([
              issue(
                'SYSTEM_ACCOUNT_MISSING',
                L('حساب جاري الشركاء غير موجود', "The partners' current account doesn't exist"),
              ),
            ])
          const now = nowISO()
          const name = partnerName(input)
          const nameEn = input.nameEn?.trim() ?? ''
          const accountId = createId('acc')
          const accountName = L(
            `جاري الشريك — ${name}`,
            `Partner current account — ${nameEn || name}`,
          )
          db.accounts.push({
            id: accountId,
            code: suggestChildCode(parent, db.accounts),
            name: accountName.ar,
            nameEn: accountName.en,
            type: parent.type,
            parentId: parent.id,
            isGroup: false,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          })
          const partner: Partner = {
            id: createId('ptn'),
            name,
            ...(nameEn ? { nameEn } : {}),
            accountId,
            sharePercent: round2(input.sharePercent),
            isActive: true,
          }
          db.partners.push(partner)
          return partner
        }),
      ),

    update: (id, input) =>
      simulate(() =>
        write((db) => {
          const partner = find(db, id)
          validate(db, input, id, input.isActive)
          if (!input.isActive && partner.isActive && creditBalance(db, partner.accountId).net !== 0)
            throw new AccountingError([
              issue(
                'INVALID_STATUS',
                L(
                  'سوِّ رصيد جاري الشريك (إيداع أو سحب) قبل إيقافه',
                  "Settle the partner's current account balance (deposit or drawing) before deactivating",
                ),
              ),
            ])
          const name = partnerName(input)
          const nameEn = input.nameEn?.trim() ?? ''
          const account = db.accounts.find((a) => a.id === partner.accountId)
          if (account) {
            if (partner.name !== name && account.name.includes(partner.name))
              account.name = account.name.replace(partner.name, name)
            const oldEn = partner.nameEn || partner.name
            const newEn = nameEn || name
            if (account.nameEn && oldEn !== newEn && account.nameEn.includes(oldEn))
              account.nameEn = account.nameEn.replace(oldEn, newEn)
            account.isActive = input.isActive
            account.updatedAt = nowISO()
          }
          Object.assign(partner, {
            name,
            sharePercent: round2(input.sharePercent),
            isActive: input.isActive,
          })
          if (nameEn) partner.nameEn = nameEn
          else delete partner.nameEn
          return partner
        }),
      ),

    deposit: (input) =>
      simulate(() =>
        write((db) => {
          const partner = find(db, input.partnerId)
          if (!partner.isActive)
            throw new AccountingError([
              issue('INVALID_STATUS', L('الشريك موقوف', 'The partner is inactive')),
            ])
          const byId = indexAccounts(db.accounts)
          const into = byId.get(input.accountId)
          if (!into || !(isUnderTag(into, byId, 'bank') || isUnderTag(into, byId, 'cash')))
            throw new AccountingError([
              issue(
                'WRONG_ACCOUNT_KIND',
                L(
                  'إيداع الشريك يكون في بنك أو صندوق المكتب — لا في حساب الأمانات',
                  'A partner deposit goes to a firm bank or cash account — not the trust account',
                ),
              ),
            ])
          if (!(input.amount > 0))
            throw new AccountingError([
              issue('INVALID_AMOUNT', L('أدخل مبلغًا موجبًا', 'Enter a positive amount')),
            ])
          const memo =
            input.memo?.trim() ||
            t(
              `إيداع الشريك ${partner.name} في جاري الشركاء`,
              `Deposit by partner ${partner.name} to the partners' current account`,
            )
          return postGenerated(db, {
            date: input.date,
            memo,
            ...(input.reference?.trim() ? { reference: input.reference.trim() } : {}),
            source: { type: 'partner', id: partner.id },
            lines: [
              { accountId: input.accountId, debit: input.amount, credit: fils(0), memo },
              {
                accountId: partner.accountId,
                debit: fils(0),
                credit: input.amount,
                partnerId: partner.id,
                memo,
              },
            ],
          })
        }),
      ),
  }
}
