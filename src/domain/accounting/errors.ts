import type { LocalizedText } from '@/lib/i18n-text'

/** Validation issue with a stable code (for logic/tests) and a bilingual message (for UI). */
export interface AccountingIssue {
  code:
    | 'TOO_FEW_LINES'
    | 'LINE_EMPTY'
    | 'LINE_BOTH_SIDES'
    | 'LINE_NEGATIVE'
    | 'LINE_NOT_INTEGER'
    | 'ACCOUNT_NOT_FOUND'
    | 'ACCOUNT_INACTIVE'
    | 'ACCOUNT_IS_GROUP'
    | 'TRUST_LINE_REQUIRES_CLIENT'
    | 'RECEIVABLE_LINE_REQUIRES_CLIENT'
    | 'TRUST_OVERDRAFT'
    | 'TRUST_APPLY_EXCEEDS_RECEIVABLE'
    | 'INVALID_AMOUNT'
    | 'WRONG_ACCOUNT_KIND'
    | 'SYSTEM_ACCOUNT_MISSING'
    | 'DIMENSION_NOT_FOUND'
    | 'INSTALLMENTS_MISMATCH'
    | 'ALLOCATION_EXCEEDS_AMOUNT'
    | 'ALLOCATION_EXCEEDS_BALANCE'
    | 'INVALID_STATUS'
    | 'UNBALANCED'
    | 'ZERO_TOTAL'
    | 'INVALID_DATE'
    | 'MISSING_MEMO'
    | 'ALREADY_POSTED'
    | 'NOT_POSTED'
    | 'ALREADY_REVERSED'
    | 'REVERSAL_OF_REVERSAL'
    | 'REVERSAL_BEFORE_ORIGINAL'
    | 'INVALID_CODE'
    | 'DUPLICATE_CODE'
    | 'CODE_NOT_UNDER_PARENT'
    | 'PARENT_NOT_GROUP'
    | 'TYPE_MISMATCH'
    | 'SYSTEM_ACCOUNT'
    | 'HAS_BALANCE'
    | 'HAS_ACTIVE_CHILDREN'
    | 'GROUP_HAS_POSTINGS'
  message: LocalizedText
  /** Index of the offending journal line, when applicable. */
  lineIndex?: number
}

export class AccountingError extends Error {
  readonly issues: AccountingIssue[]
  /** All messages joined, in both languages (Error.message carries the Arabic). */
  readonly localized: LocalizedText
  constructor(issues: AccountingIssue[]) {
    const localized = {
      ar: issues.map((i) => i.message.ar).join(' — '),
      en: issues.map((i) => i.message.en).join(' — '),
    }
    super(localized.ar)
    this.name = 'AccountingError'
    this.issues = issues
    this.localized = localized
  }
}

export function issue(
  code: AccountingIssue['code'],
  message: LocalizedText,
  lineIndex?: number,
): AccountingIssue {
  return lineIndex === undefined ? { code, message } : { code, message, lineIndex }
}
