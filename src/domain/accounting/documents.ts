/**
 * Commercial documents → journal lines. Pure functions: the repository layer
 * persists the document, then posts the lines produced here through the same
 * validation as any manual entry (double entry + trust rule).
 *
 *   Invoice  (فاتورة)    Dr Receivables(client,case)  / Cr Fee revenue (per line) + Cr VAT output
 *   Receipt  (سند قبض)   fees:  Dr Firm bank/cash      / Cr Receivables(client[,case per invoice])
 *                         trust: Dr Trust bank          / Cr Client trust(client,case)
 *   Payment  (سند صرف)   see PAYMENT_KINDS below.
 */
import { add, fils, percentOf, sum, type Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'
import { AccountingError, issue, type AccountingIssue } from './errors'
import { accountIdsUnderTag, indexAccounts, isUnderTag } from './tree'
import type { Account, JournalLine, SystemAccountTag } from './types'
import { L, type Lang, type LocalizedText, pickText } from '@/lib/i18n-text'

export type PostingLine = Omit<JournalLine, 'id'>

// ---------------------------------------------------------------------------
// Totals & VAT
// ---------------------------------------------------------------------------

export interface DocumentLine {
  id: Id
  description: string
  /** Net amount (excluding VAT). */
  amount: Fils
  /** Revenue account credited when invoiced. */
  revenueAccountId: Id
}

export interface VatSpec {
  enabled: boolean
  /** Basis points: 500 = 5%. */
  rateBp: number
}

export interface DocumentTotals {
  subtotal: Fils
  vat: Fils
  total: Fils
}

/** VAT is computed once on the subtotal (UAE tax invoices show the total VAT). */
export function documentTotals(
  lines: readonly Pick<DocumentLine, 'amount'>[],
  vat: VatSpec,
): DocumentTotals {
  const subtotal = sum(lines.map((l) => l.amount))
  const tax = vat.enabled ? percentOf(subtotal, vat.rateBp) : fils(0)
  return { subtotal, vat: tax, total: add(subtotal, tax) }
}

/** Default VAT for a document date, from firm settings (no VAT before registration). */
export function vatFor(
  date: ISODate,
  settings: { enabled: boolean; rateBp: number; effectiveFrom: ISODate },
): VatSpec {
  return { enabled: settings.enabled && date >= settings.effectiveFrom, rateBp: settings.rateBp }
}

export interface Installment {
  dueDate: ISODate
  amount: Fils
  note?: string
}

export function installmentIssues(
  installments: readonly Installment[],
  total: Fils,
): AccountingIssue[] {
  if (installments.length === 0) return []
  const issues: AccountingIssue[] = []
  if (installments.some((i) => !Number.isSafeInteger(i.amount) || i.amount <= 0))
    issues.push(
      issue(
        'INVALID_AMOUNT',
        L('قيمة كل دفعة يجب أن تكون أكبر من صفر', 'Each installment must be greater than zero'),
      ),
    )
  const scheduled = sum(installments.map((i) => i.amount))
  if (scheduled !== total)
    issues.push(
      issue(
        'INSTALLMENTS_MISMATCH',
        L(
          `مجموع الدفعات (${(scheduled / 100).toFixed(2)}) لا يساوي إجمالي العرض (${(total / 100).toFixed(2)})`,
          `The installments total (${(scheduled / 100).toFixed(2)}) does not equal the quote total (${(total / 100).toFixed(2)})`,
        ),
      ),
    )
  const dates = installments.map((i) => i.dueDate)
  if (dates.some((d, i) => i > 0 && d < (dates[i - 1] ?? d)))
    issues.push(
      issue(
        'INVALID_DATE',
        L('تواريخ الدفعات يجب أن تكون تصاعدية', 'Installment dates must be in ascending order'),
      ),
    )
  return issues
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function firstPostable(accounts: readonly Account[], tag: SystemAccountTag): Account | undefined {
  const ids = accountIdsUnderTag(accounts, tag)
  return accounts
    .filter((a) => ids.has(a.id) && !a.isGroup && a.isActive)
    .sort((a, b) => a.code.localeCompare(b.code))[0]
}

function requireSystem(
  accounts: readonly Account[],
  tag: SystemAccountTag,
  name: LocalizedText,
  issues: AccountingIssue[],
) {
  const a = firstPostable(accounts, tag)
  if (!a)
    issues.push(
      issue(
        'SYSTEM_ACCOUNT_MISSING',
        L(
          `لا يوجد حساب "${name.ar}" نشط في الدليل`,
          `No active "${name.en}" account in the chart of accounts`,
        ),
      ),
    )
  return a?.id ?? ''
}

type AccountCheck = (a: Account, byId: ReadonlyMap<Id, Account>) => boolean

function requireAccount(
  byId: ReadonlyMap<Id, Account>,
  id: Id | undefined,
  check: AccountCheck,
  message: LocalizedText,
  issues: AccountingIssue[],
) {
  const a = id ? byId.get(id) : undefined
  if (!a || a.isGroup || !a.isActive || !check(a, byId))
    issues.push(issue('WRONG_ACCOUNT_KIND', message))
}

const isFirmMoney: AccountCheck = (a, byId) =>
  isUnderTag(a, byId, 'bank') || isUnderTag(a, byId, 'cash')
const isTrustBank: AccountCheck = (a, byId) => isUnderTag(a, byId, 'trust_bank')

function positive(amount: number, issues: AccountingIssue[], label = L('المبلغ', 'Amount')) {
  if (!Number.isSafeInteger(amount) || amount <= 0)
    issues.push(
      issue(
        'INVALID_AMOUNT',
        L(`${label.ar} يجب أن يكون أكبر من صفر`, `${label.en} must be greater than zero`),
      ),
    )
}

const zero = fils(0)
const dims = (clientId: Id, caseId?: Id) => ({ clientId, ...(caseId ? { caseId } : {}) })

// ---------------------------------------------------------------------------
// Invoice
// ---------------------------------------------------------------------------

export interface InvoicePostingInput {
  clientId: Id
  caseId?: Id
  lines: readonly DocumentLine[]
  vat: VatSpec
  /** Language of generated line memos (default Arabic). */
  lang?: Lang
}

export function invoiceJournalLines(
  input: InvoicePostingInput,
  accounts: readonly Account[],
): PostingLine[] {
  const byId = indexAccounts(accounts)
  const issues: AccountingIssue[] = []
  if (input.lines.length === 0)
    issues.push(
      issue(
        'TOO_FEW_LINES',
        L(
          'الفاتورة يجب أن تحتوي على بند واحد على الأقل',
          'The invoice must have at least one line',
        ),
      ),
    )
  input.lines.forEach((l, i) => {
    positive(l.amount, issues, L(`مبلغ البند ${i + 1}`, `Line ${i + 1} amount`))
    requireAccount(
      byId,
      l.revenueAccountId,
      (a) => a.type === 'revenue',
      L(`البند ${i + 1}: اختر حساب إيراد`, `Line ${i + 1}: choose a revenue account`),
      issues,
    )
  })
  const receivable = requireSystem(accounts, 'receivables', L('العملاء', 'Receivables'), issues)
  const totals = documentTotals(input.lines, input.vat)
  const vatAccount =
    totals.vat > 0
      ? requireSystem(
          accounts,
          'vat_output',
          L('ضريبة القيمة المضافة — مخرجات', 'VAT — output'),
          issues,
        )
      : ''
  if (issues.length) throw new AccountingError(issues)

  const d = dims(input.clientId, input.caseId)
  return [
    { accountId: receivable, debit: totals.total, credit: zero, ...d },
    ...input.lines.map((l) => ({
      accountId: l.revenueAccountId,
      debit: zero,
      credit: l.amount,
      memo: l.description,
      ...d,
    })),
    ...(totals.vat > 0
      ? [
          {
            accountId: vatAccount,
            debit: zero,
            credit: totals.vat,
            memo: pickText(
              L(
                `ضريبة القيمة المضافة ${input.vat.rateBp / 100}%`,
                `VAT ${input.vat.rateBp / 100}%`,
              ),
              input.lang ?? 'ar',
            ),
          },
        ]
      : []),
  ]
}

// ---------------------------------------------------------------------------
// Receipt voucher
// ---------------------------------------------------------------------------

export interface ReceiptAllocation {
  invoiceId: Id
  /** Case of the invoice, so collections flow into case profitability. */
  caseId?: Id
  amount: Fils
}

export interface ReceiptPostingInput {
  /** fees = pays invoices / on account; trust = deposit into client trust. */
  purpose: 'fees' | 'trust'
  clientId: Id
  caseId?: Id
  amount: Fils
  /** fees → firm bank/cash; trust → trust bank. */
  depositAccountId: Id
  allocations: readonly ReceiptAllocation[]
  /** Language of generated line memos (default Arabic). */
  lang?: Lang
}

export function receiptJournalLines(
  input: ReceiptPostingInput,
  accounts: readonly Account[],
): PostingLine[] {
  const byId = indexAccounts(accounts)
  const issues: AccountingIssue[] = []
  positive(input.amount, issues)
  if (input.purpose === 'trust') {
    requireAccount(
      byId,
      input.depositAccountId,
      isTrustBank,
      L(
        'أمانات الموكلين تُودع في حساب بنك الأمانات المنفصل فقط',
        'Client trust money can only be deposited into the separate trust bank account',
      ),
      issues,
    )
    if (input.allocations.length)
      issues.push(
        issue(
          'WRONG_ACCOUNT_KIND',
          L('إيداع الأمانة لا يُخصص على فواتير', "A trust deposit can't be allocated to invoices"),
        ),
      )
    const trust = requireSystem(
      accounts,
      'trust_liability',
      L('أمانات الغير', 'Trust liability'),
      issues,
    )
    if (issues.length) throw new AccountingError(issues)
    return [
      { accountId: input.depositAccountId, debit: input.amount, credit: zero },
      {
        accountId: trust,
        debit: zero,
        credit: input.amount,
        ...dims(input.clientId, input.caseId),
      },
    ]
  }

  requireAccount(
    byId,
    input.depositAccountId,
    isFirmMoney,
    L(
      'اختر بنك أو صندوق المكتب — لا تُحصّل الأتعاب في حساب الأمانات',
      "Choose a firm bank or cash account — fees can't be collected into the trust account",
    ),
    issues,
  )
  input.allocations.forEach((a, i) =>
    positive(a.amount, issues, L(`مبلغ التخصيص ${i + 1}`, `Allocation ${i + 1} amount`)),
  )
  const allocated = sum(input.allocations.map((a) => a.amount))
  if (allocated > input.amount)
    issues.push(
      issue(
        'ALLOCATION_EXCEEDS_AMOUNT',
        L(
          'مجموع المبالغ المخصصة للفواتير أكبر من مبلغ السند',
          'The amounts allocated to invoices exceed the voucher amount',
        ),
      ),
    )
  const receivable = requireSystem(accounts, 'receivables', L('العملاء', 'Receivables'), issues)
  if (issues.length) throw new AccountingError(issues)

  const onAccount = fils(input.amount - allocated)
  return [
    { accountId: input.depositAccountId, debit: input.amount, credit: zero },
    ...input.allocations.map((a) => ({
      accountId: receivable,
      debit: zero,
      credit: a.amount,
      ...dims(input.clientId, a.caseId),
    })),
    ...(onAccount > 0
      ? [
          {
            accountId: receivable,
            debit: zero,
            credit: onAccount,
            memo: pickText(L('دفعة تحت الحساب', 'Payment on account'), input.lang ?? 'ar'),
            ...dims(input.clientId, input.caseId),
          },
        ]
      : []),
  ]
}

// ---------------------------------------------------------------------------
// Payment voucher
// ---------------------------------------------------------------------------

export const PAYMENT_KINDS = [
  'office_expense', // مصروف مكتب: Dr expense (+VAT input) / Cr firm bank|cash
  'court_fee_receivable', // رسوم محكمة على حساب الموكل: Dr Receivables(client) / Cr firm bank|cash
  'court_fee_trust', // رسوم محكمة من أمانة الموكل: Dr Client trust / Cr Trust bank
  'trust_refund', // رد أمانة: Dr Client trust / Cr Trust bank
  'partner_drawing', // مسحوبات شريك: Dr Partner current / Cr firm bank|cash
] as const
export type PaymentKind = (typeof PAYMENT_KINDS)[number]

export interface PaymentPostingInput {
  kind: PaymentKind
  amount: Fils
  /** Paid from: firm bank/cash, or trust bank for trust kinds. */
  payFromAccountId: Id
  /** office_expense: the expense account; partner_drawing: the partner's current account. */
  debitAccountId?: Id
  /** office_expense only: recoverable input VAT included in `amount`. */
  vatAmount?: Fils
  clientId?: Id
  caseId?: Id
  partnerId?: Id
  memo?: string
  /** Language of generated line memos (default Arabic). */
  lang?: Lang
}

export function paymentJournalLines(
  input: PaymentPostingInput,
  accounts: readonly Account[],
): PostingLine[] {
  const byId = indexAccounts(accounts)
  const issues: AccountingIssue[] = []
  positive(input.amount, issues)
  const memo = input.memo ? { memo: input.memo } : {}
  const fromTrust = input.kind === 'court_fee_trust' || input.kind === 'trust_refund'
  requireAccount(
    byId,
    input.payFromAccountId,
    fromTrust ? isTrustBank : isFirmMoney,
    fromTrust
      ? L(
          'المدفوع من أمانة الموكل يُصرف من حساب بنك الأمانات فقط',
          "Payments from a client's trust must come from the trust bank account",
        )
      : L(
          'اختر بنك أو صندوق المكتب — لا يُصرف من حساب الأمانات لغير الموكل',
          'Choose a firm bank or cash account — trust money can only be spent for its client',
        ),
    issues,
  )
  if (input.kind !== 'office_expense' && input.kind !== 'partner_drawing' && !input.clientId)
    issues.push(issue('TRUST_LINE_REQUIRES_CLIENT', L('اختر الموكل', 'Choose a client')))

  let lines: PostingLine[] = []
  switch (input.kind) {
    case 'office_expense': {
      requireAccount(
        byId,
        input.debitAccountId,
        (a) => a.type === 'expense',
        L('اختر حساب المصروف', 'Choose the expense account'),
        issues,
      )
      const vat = input.vatAmount ?? zero
      if (vat < 0 || vat >= input.amount)
        issues.push(
          issue(
            'INVALID_AMOUNT',
            L('ضريبة المدخلات يجب أن تكون أقل من المبلغ', 'Input VAT must be less than the amount'),
          ),
        )
      const vatAccount =
        vat > 0
          ? requireSystem(
              accounts,
              'vat_input',
              L('ضريبة القيمة المضافة — مدخلات', 'VAT — input'),
              issues,
            )
          : ''
      const optionalDims = input.clientId ? dims(input.clientId, input.caseId) : {}
      lines = [
        {
          accountId: input.debitAccountId ?? '',
          debit: fils(input.amount - vat),
          credit: zero,
          ...optionalDims,
          ...memo,
        },
        ...(vat > 0
          ? [
              {
                accountId: vatAccount,
                debit: vat,
                credit: zero,
                memo: pickText(L('ضريبة مدخلات', 'Input VAT'), input.lang ?? 'ar'),
              },
            ]
          : []),
        { accountId: input.payFromAccountId, debit: zero, credit: input.amount, ...memo },
      ]
      break
    }
    case 'court_fee_receivable': {
      const receivable = requireSystem(accounts, 'receivables', L('العملاء', 'Receivables'), issues)
      lines = [
        {
          accountId: receivable,
          debit: input.amount,
          credit: zero,
          ...dims(input.clientId ?? '', input.caseId),
          ...memo,
        },
        { accountId: input.payFromAccountId, debit: zero, credit: input.amount, ...memo },
      ]
      break
    }
    case 'court_fee_trust':
    case 'trust_refund': {
      const trust = requireSystem(
        accounts,
        'trust_liability',
        L('أمانات الغير', 'Trust liability'),
        issues,
      )
      lines = [
        {
          accountId: trust,
          debit: input.amount,
          credit: zero,
          ...dims(input.clientId ?? '', input.caseId),
          ...memo,
        },
        { accountId: input.payFromAccountId, debit: zero, credit: input.amount, ...memo },
      ]
      break
    }
    case 'partner_drawing': {
      requireAccount(
        byId,
        input.debitAccountId,
        (a, m) => isUnderTag(a, m, 'partners_current'),
        L('اختر حساب جاري الشريك', "Choose the partner's current account"),
        issues,
      )
      lines = [
        {
          accountId: input.debitAccountId ?? '',
          debit: input.amount,
          credit: zero,
          ...(input.partnerId ? { partnerId: input.partnerId } : {}),
          ...memo,
        },
        { accountId: input.payFromAccountId, debit: zero, credit: input.amount, ...memo },
      ]
      break
    }
  }
  if (issues.length) throw new AccountingError(issues)
  return lines
}

// ---------------------------------------------------------------------------
// Invoice payment status
// ---------------------------------------------------------------------------

export type InvoicePaymentState = 'unpaid' | 'partial' | 'paid'

export function invoicePaymentState(total: Fils, paid: Fils): InvoicePaymentState {
  if (paid <= 0) return 'unpaid'
  return paid >= total ? 'paid' : 'partial'
}
