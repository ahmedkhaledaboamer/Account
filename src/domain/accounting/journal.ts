/**
 * Journal entry rules (double entry):
 * - ≥ 2 lines; each line has exactly one positive side (integer fils)
 * - accounts exist, are active and postable (not groups)
 * - Σ debit = Σ credit > 0
 * - lines on the client-trust liability must name the client (trust sub-ledger)
 * - posted entries are immutable; corrections are reversal entries
 */
import { isISODate } from '@/lib/dates'
import { fils, sumBy, ZERO, type Fils } from '@/lib/money'
import type { ISODate, ISODateTime, Id } from '@/types'
import { AccountingError, issue, type AccountingIssue } from './errors'
import { isUnderTag } from './tree'
import type { Account, JournalEntry, JournalLine, SideTotals } from './types'
import { L, type Lang, pickText } from '@/lib/i18n-text'

export interface EntryTotals extends SideTotals {
  /** debit − credit; 0 when balanced. */
  difference: Fils
  isBalanced: boolean
}

export function entryTotals(lines: readonly Pick<JournalLine, 'debit' | 'credit'>[]): EntryTotals {
  const debit = sumBy(lines, (l) => l.debit)
  const credit = sumBy(lines, (l) => l.credit)
  const difference = fils(debit - credit)
  return { debit, credit, difference, isBalanced: difference === 0 && debit > 0 }
}

export type EntryDraft = Pick<JournalEntry, 'date' | 'memo' | 'lines'>

/** Every problem preventing this entry from being posted (empty = postable). */
export function validateEntry(
  entry: EntryDraft,
  accounts: ReadonlyMap<Id, Account>,
): AccountingIssue[] {
  const issues: AccountingIssue[] = []

  if (!isISODate(entry.date))
    issues.push(issue('INVALID_DATE', L('تاريخ القيد غير صالح', 'Invalid entry date')))
  if (!entry.memo.trim())
    issues.push(issue('MISSING_MEMO', L('بيان القيد مطلوب', 'The entry description is required')))
  if (entry.lines.length < 2)
    issues.push(
      issue(
        'TOO_FEW_LINES',
        L('القيد يجب أن يحتوي على سطرين على الأقل', 'An entry needs at least two lines'),
      ),
    )

  entry.lines.forEach((line, i) => {
    const n = i + 1
    if (!Number.isSafeInteger(line.debit) || !Number.isSafeInteger(line.credit)) {
      issues.push(
        issue('LINE_NOT_INTEGER', L(`السطر ${n}: مبلغ غير صالح`, `Line ${n}: invalid amount`), i),
      )
      return
    }
    if (line.debit < 0 || line.credit < 0)
      issues.push(
        issue(
          'LINE_NEGATIVE',
          L(`السطر ${n}: لا يُسمح بمبالغ سالبة`, `Line ${n}: negative amounts aren't allowed`),
          i,
        ),
      )
    if (line.debit > 0 && line.credit > 0)
      issues.push(
        issue(
          'LINE_BOTH_SIDES',
          L(
            `السطر ${n}: لا يمكن أن يكون مدينًا ودائنًا معًا`,
            `Line ${n}: a line can't be both a debit and a credit`,
          ),
          i,
        ),
      )
    if (line.debit === 0 && line.credit === 0)
      issues.push(
        issue(
          'LINE_EMPTY',
          L(`السطر ${n}: أدخل مبلغًا مدينًا أو دائنًا`, `Line ${n}: enter a debit or a credit amount`),
          i,
        ),
      )

    const account = accounts.get(line.accountId)
    if (!account) {
      issues.push(
        issue(
          'ACCOUNT_NOT_FOUND',
          L(`السطر ${n}: اختر حسابًا صحيحًا`, `Line ${n}: choose a valid account`),
          i,
        ),
      )
      return
    }
    if (account.isGroup)
      issues.push(
        issue(
          'ACCOUNT_IS_GROUP',
          L(
            `السطر ${n}: الحساب "${account.name}" حساب تجميعي ولا يقبل الترحيل`,
            `Line ${n}: "${account.nameEn || account.name}" is a group account and can't be posted to`,
          ),
          i,
        ),
      )
    if (!account.isActive)
      issues.push(
        issue(
          'ACCOUNT_INACTIVE',
          L(
            `السطر ${n}: الحساب "${account.name}" موقوف`,
            `Line ${n}: account "${account.nameEn || account.name}" is inactive`,
          ),
          i,
        ),
      )
    if (!line.clientId && isUnderTag(account, accounts, 'trust_liability'))
      issues.push(
        issue(
          'TRUST_LINE_REQUIRES_CLIENT',
          L(
            `السطر ${n}: حركات أمانات الموكلين يجب أن تُربط بموكل`,
            `Line ${n}: client trust lines must be linked to a client`,
          ),
          i,
        ),
      )
    else if (!line.clientId && isUnderTag(account, accounts, 'receivables'))
      issues.push(
        issue(
          'RECEIVABLE_LINE_REQUIRES_CLIENT',
          L(
            `السطر ${n}: حركات حساب العملاء يجب أن تُربط بموكل لتظهر في كشف حسابه`,
            `Line ${n}: receivables lines must be linked to a client so they appear on the client's statement`,
          ),
          i,
        ),
      )
  })

  // Totals are only meaningful when every amount is a valid integer.
  if (entry.lines.some((l) => !Number.isSafeInteger(l.debit) || !Number.isSafeInteger(l.credit)))
    return issues
  const totals = entryTotals(entry.lines)
  if (totals.debit === 0 && totals.credit === 0) {
    if (entry.lines.length >= 2)
      issues.push(
        issue(
          'ZERO_TOTAL',
          L('إجمالي القيد لا يمكن أن يكون صفرًا', "The entry total can't be zero"),
        ),
      )
  } else if (totals.difference !== 0) {
    issues.push(
      issue(
        'UNBALANCED',
        L(
          'القيد غير متوازن: مجموع المدين لا يساوي مجموع الدائن',
          "The entry isn't balanced: total debits don't equal total credits",
        ),
      ),
    )
  }
  return issues
}

export function assertPostable(entry: EntryDraft, accounts: ReadonlyMap<Id, Account>): void {
  const issues = validateEntry(entry, accounts)
  if (issues.length > 0) throw new AccountingError(issues)
}

/** Drafts are editable; posted entries never are. */
export function assertEditable(entry: Pick<JournalEntry, 'status'>): void {
  if (entry.status === 'posted') {
    throw new AccountingError([
      issue(
        'ALREADY_POSTED',
        L(
          'لا يمكن تعديل أو حذف قيد مُرحّل. استخدم قيدًا عكسيًا للتصحيح.',
          "A posted entry can't be edited or deleted. Use a reversal entry to correct it.",
        ),
      ),
    ])
  }
}

/** Validate and return the posted version of a draft. */
export function postEntry(
  entry: JournalEntry,
  options: { number: string; now: ISODateTime; accounts: ReadonlyMap<Id, Account> },
): JournalEntry {
  assertEditable(entry)
  assertPostable(entry, options.accounts)
  return {
    ...entry,
    status: 'posted',
    number: options.number,
    postedAt: options.now,
    updatedAt: options.now,
    // Normalize empty sides to exact zero.
    lines: entry.lines.map((l) => ({ ...l, debit: l.debit || ZERO, credit: l.credit || ZERO })),
  }
}

export interface ReversalOptions {
  id: Id
  number: string
  date: ISODate
  memo?: string
  now: ISODateTime
  newLineId: () => Id
  /** Language of the generated memo when none is given (default Arabic). */
  lang?: Lang
}

/**
 * Build the reversal (عكس القيد) of a posted entry: same accounts and
 * dimensions with debit/credit swapped, posted immediately. Returns the
 * reversal and the original marked with `reversedById` (its lines untouched).
 */
export function reverseEntry(
  original: JournalEntry,
  options: ReversalOptions,
): { reversal: JournalEntry; original: JournalEntry } {
  const problems: AccountingIssue[] = []
  if (original.status !== 'posted')
    problems.push(
      issue('NOT_POSTED', L('لا يمكن عكس قيد غير مُرحّل', 'Only posted entries can be reversed')),
    )
  if (original.reversedById)
    problems.push(
      issue(
        'ALREADY_REVERSED',
        L('تم عكس هذا القيد من قبل', 'This entry has already been reversed'),
      ),
    )
  if (original.source.type === 'reversal')
    problems.push(
      issue(
        'REVERSAL_OF_REVERSAL',
        L(
          'لا يمكن عكس قيد عكسي؛ أنشئ قيدًا جديدًا بدلًا من ذلك',
          "A reversal entry can't be reversed; create a new entry instead",
        ),
      ),
    )
  if (!isISODate(options.date))
    problems.push(issue('INVALID_DATE', L('تاريخ القيد العكسي غير صالح', 'Invalid reversal date')))
  else if (options.date < original.date)
    problems.push(
      issue(
        'REVERSAL_BEFORE_ORIGINAL',
        L(
          'تاريخ القيد العكسي لا يمكن أن يسبق تاريخ القيد الأصلي',
          "The reversal date can't be before the original entry's date",
        ),
      ),
    )
  if (problems.length > 0) throw new AccountingError(problems)

  const reversal: JournalEntry = {
    id: options.id,
    number: options.number,
    date: options.date,
    memo:
      options.memo?.trim() ||
      pickText(
        L(
          `عكس القيد ${original.number ?? ''}: ${original.memo}`,
          `Reversal of ${original.number ?? ''}: ${original.memo}`,
        ),
        options.lang ?? 'ar',
      ).trim(),
    ...(original.reference ? { reference: original.reference } : {}),
    status: 'posted',
    source: {
      type: 'reversal',
      id: original.id,
      ...(original.number ? { number: original.number } : {}),
    },
    reversalOfId: original.id,
    lines: original.lines.map((l) => ({
      ...l,
      id: options.newLineId(),
      debit: l.credit,
      credit: l.debit,
    })),
    createdAt: options.now,
    updatedAt: options.now,
    postedAt: options.now,
  }
  return { reversal, original: { ...original, reversedById: reversal.id, updatedAt: options.now } }
}

/** Display status: a posted entry that has been reversed shows as "reversed". */
export function displayStatus(
  entry: Pick<JournalEntry, 'status' | 'reversedById' | 'reversalOfId'>,
) {
  if (entry.status === 'draft') return 'draft' as const
  if (entry.reversedById) return 'reversed' as const
  if (entry.reversalOfId) return 'reversal' as const
  return 'posted' as const
}
export type EntryDisplayStatus = ReturnType<typeof displayStatus>
