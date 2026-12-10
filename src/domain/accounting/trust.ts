/**
 * Client trust money (أمانات الموكلين). Each client's trust balance is the
 * credit balance of the trust-liability sub-ledger for that client. It must
 * never go negative: the firm can't spend more of a client's money than it holds.
 */
import { fils, type Fils } from '@/lib/money'
import type { Id } from '@/types'
import { EMPTY_TOTALS, signedBalance, subledgerTotals } from './balances'
import { AccountingError, issue, type AccountingIssue } from './errors'
import { accountIdsUnderTag, isUnderTag } from './tree'
import type { Account, JournalEntry, JournalLine, SystemAccountTag } from './types'
import { L } from '@/lib/i18n-text'

/** Trust balance per client id (positive = money held for the client). */
export function clientTrustBalances(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
): Map<Id, Fils> {
  const totals = subledgerTotals(
    entries,
    accountIdsUnderTag(accounts, 'trust_liability'),
    'clientId',
  )
  return new Map([...totals].map(([clientId, t]) => [clientId, signedBalance(t, 'liability')]))
}

export function clientTrustBalance(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
  clientId: Id,
): Fils {
  return clientTrustBalances(accounts, entries).get(clientId) ?? fils(0)
}

/**
 * Issues if posting `lines` would make any client's trust balance negative.
 * `clientName` resolves ids for the message (falls back to the id).
 */
export function trustOverdraftIssues(
  lines: readonly JournalLine[],
  accounts: readonly Account[],
  postedEntries: readonly JournalEntry[],
  clientName: (clientId: Id) => string = (id) => id,
): AccountingIssue[] {
  const trustIds = accountIdsUnderTag(accounts, 'trust_liability')
  const delta = new Map<Id, number>()
  for (const line of lines) {
    if (!line.clientId || !trustIds.has(line.accountId)) continue
    delta.set(line.clientId, (delta.get(line.clientId) ?? 0) + line.credit - line.debit)
  }
  if (delta.size === 0) return []
  const current = subledgerTotals(postedEntries, trustIds, 'clientId')
  const issues: AccountingIssue[] = []
  for (const [clientId, change] of delta) {
    if (change >= 0) continue
    const before = signedBalance(current.get(clientId) ?? EMPTY_TOTALS, 'liability')
    if (before + change < 0) {
      issues.push(
        issue(
          'TRUST_OVERDRAFT',
          L(
            `رصيد أمانات الموكل "${clientName(clientId)}" لا يكفي: المتاح ${(before / 100).toFixed(2)} والمطلوب ${(-change / 100).toFixed(2)} درهم`,
            `Not enough trust balance for client "${clientName(clientId)}": AED ${(before / 100).toFixed(2)} available, AED ${(-change / 100).toFixed(2)} needed`,
          ),
        ),
      )
    }
  }
  return issues
}

// ---------------------------------------------------------------------------
// Trust transactions → journal lines
// ---------------------------------------------------------------------------

/**
 * - deposit:       client hands money to hold        Dr trust bank      / Cr client trust
 * - refund:        return unused money to the client Dr client trust    / Cr trust bank
 * - disbursement:  pay court fees etc. on the client's behalf from their money
 *                                                    Dr client trust    / Cr trust bank
 * - apply_to_fees: with the client's authorisation, settle the firm's invoice from trust.
 *                  Two legs keep both books right:   Dr client trust    / Cr receivables (client)
 *                                                    Dr firm bank/cash  / Cr trust bank
 */
export const TRUST_TRANSACTION_KINDS = [
  'deposit',
  'refund',
  'disbursement',
  'apply_to_fees',
] as const
export type TrustTransactionKind = (typeof TRUST_TRANSACTION_KINDS)[number]

export interface TrustLinesInput {
  kind: TrustTransactionKind
  clientId: Id
  caseId?: Id
  amount: Fils
  /** Asset account holding client money (under the `trust_bank` tag). */
  trustAccountId: Id
  /** apply_to_fees only: firm bank/cash account receiving the fees. */
  firmAccountId?: Id
  memo?: string
}

export type TrustLine = Omit<JournalLine, 'id'>

function firstPostableUnder(
  accounts: readonly Account[],
  tag: SystemAccountTag,
): Account | undefined {
  const ids = accountIdsUnderTag(accounts, tag)
  return accounts
    .filter((a) => ids.has(a.id) && !a.isGroup && a.isActive)
    .sort((a, b) => a.code.localeCompare(b.code))[0]
}

/**
 * Build the balanced journal lines for a trust transaction. Throws
 * `AccountingError` for invalid input. The overdraft rule itself is enforced
 * at posting time by `trustOverdraftIssues`.
 */
export function buildTrustLines(
  input: TrustLinesInput,
  accounts: readonly Account[],
  postedEntries: readonly JournalEntry[],
): TrustLine[] {
  const byId = new Map(accounts.map((a) => [a.id, a]))
  const issues: AccountingIssue[] = []
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0)
    issues.push(
      issue(
        'INVALID_AMOUNT',
        L('المبلغ يجب أن يكون أكبر من صفر', 'The amount must be greater than zero'),
      ),
    )

  const trustAccount = byId.get(input.trustAccountId)
  if (
    !trustAccount ||
    trustAccount.isGroup ||
    !trustAccount.isActive ||
    !isUnderTag(trustAccount, byId, 'trust_bank')
  )
    issues.push(
      issue(
        'WRONG_ACCOUNT_KIND',
        L(
          'اختر حساب بنك الأمانات (حساب أموال الموكلين المنفصل)',
          'Choose the trust bank account (the separate client money account)',
        ),
      ),
    )

  const liability = firstPostableUnder(accounts, 'trust_liability')
  if (!liability)
    issues.push(
      issue(
        'SYSTEM_ACCOUNT_MISSING',
        L(
          'لا يوجد حساب أمانات الغير نشط في الدليل',
          'No active trust liability account in the chart of accounts',
        ),
      ),
    )

  let receivable: Account | undefined
  let firmAccount: Account | undefined
  if (input.kind === 'apply_to_fees') {
    receivable = firstPostableUnder(accounts, 'receivables')
    if (!receivable)
      issues.push(
        issue(
          'SYSTEM_ACCOUNT_MISSING',
          L(
            'لا يوجد حساب عملاء نشط في الدليل',
            'No active receivables account in the chart of accounts',
          ),
        ),
      )
    firmAccount = input.firmAccountId ? byId.get(input.firmAccountId) : undefined
    const isFirmMoney =
      firmAccount &&
      !firmAccount.isGroup &&
      firmAccount.isActive &&
      (isUnderTag(firmAccount, byId, 'bank') || isUnderTag(firmAccount, byId, 'cash'))
    if (!isFirmMoney)
      issues.push(
        issue(
          'WRONG_ACCOUNT_KIND',
          L(
            'اختر حساب البنك أو الصندوق الخاص بالمكتب لاستلام الأتعاب',
            "Choose the firm's bank or cash account to receive the fees",
          ),
        ),
      )
    else if (receivable && Number.isSafeInteger(input.amount)) {
      const owed = subledgerTotals(
        postedEntries,
        accountIdsUnderTag(accounts, 'receivables'),
        'clientId',
      ).get(input.clientId)
      const balance = owed ? owed.debit - owed.credit : 0
      if (input.amount > balance)
        issues.push(
          issue(
            'TRUST_APPLY_EXCEEDS_RECEIVABLE',
            L(
              `المبلغ أكبر من الأتعاب المستحقة على الموكل (${(Math.max(balance, 0) / 100).toFixed(2)} درهم)`,
              `The amount exceeds the fees the client owes (AED ${(Math.max(balance, 0) / 100).toFixed(2)})`,
            ),
          ),
        )
    }
  }
  if (issues.length) throw new AccountingError(issues)

  const zero = fils(0)
  const dims = { clientId: input.clientId, ...(input.caseId ? { caseId: input.caseId } : {}) }
  const memo = input.memo ? { memo: input.memo } : {}
  const trustId = input.trustAccountId
  const liabilityId = liability?.id ?? ''
  switch (input.kind) {
    case 'deposit':
      return [
        { accountId: trustId, debit: input.amount, credit: zero, ...memo },
        { accountId: liabilityId, debit: zero, credit: input.amount, ...dims, ...memo },
      ]
    case 'refund':
    case 'disbursement':
      return [
        { accountId: liabilityId, debit: input.amount, credit: zero, ...dims, ...memo },
        { accountId: trustId, debit: zero, credit: input.amount, ...memo },
      ]
    case 'apply_to_fees':
      return [
        { accountId: liabilityId, debit: input.amount, credit: zero, ...dims, ...memo },
        { accountId: receivable?.id ?? '', debit: zero, credit: input.amount, ...dims, ...memo },
        { accountId: input.firmAccountId ?? '', debit: input.amount, credit: zero, ...memo },
        { accountId: trustId, debit: zero, credit: input.amount, ...memo },
      ]
  }
}
