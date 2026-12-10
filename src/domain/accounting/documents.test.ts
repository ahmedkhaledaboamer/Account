import { describe, expect, it } from 'vitest'
import { fils } from '@/lib/money'
import {
  documentTotals,
  installmentIssues,
  invoiceJournalLines,
  invoicePaymentState,
  paymentJournalLines,
  receiptJournalLines,
  vatFor,
  type PostingLine,
} from './documents'
import { type AccountingError } from './errors'
import { entryTotals } from './journal'
import { accounts } from './test-fixtures'

const sides = (lines: PostingLine[]) => lines.map((l) => [l.accountId, l.debit, l.credit])
const codesOf = (fn: () => unknown) => {
  try {
    fn()
    return []
  } catch (e) {
    return (e as AccountingError).issues.map((i) => i.code)
  }
}

describe('documentTotals / VAT', () => {
  it('computes 5% VAT on the subtotal with exact rounding', () => {
    expect(
      documentTotals([{ amount: fils(1_000_000) }, { amount: fils(333) }], {
        enabled: true,
        rateBp: 500,
      }),
    ).toEqual({
      subtotal: 1_000_333,
      vat: 50_017, // 50,016.65 → rounds half-up
      total: 1_050_350,
    })
    expect(documentTotals([{ amount: fils(1000) }], { enabled: false, rateBp: 500 }).vat).toBe(0)
  })

  it('applies no VAT before the registration date', () => {
    const settings = { enabled: true, rateBp: 500, effectiveFrom: '2026-09-01' }
    expect(vatFor('2026-08-31', settings).enabled).toBe(false)
    expect(vatFor('2026-09-01', settings).enabled).toBe(true)
  })

  it('validates installment schedules', () => {
    const ok = [
      { dueDate: '2026-01-01', amount: fils(600) },
      { dueDate: '2026-02-01', amount: fils(400) },
    ]
    expect(installmentIssues(ok, fils(1000))).toEqual([])
    expect(installmentIssues(ok, fils(1100)).map((i) => i.code)).toEqual(['INSTALLMENTS_MISMATCH'])
    expect(installmentIssues([...ok].reverse(), fils(1000)).map((i) => i.code)).toEqual([
      'INVALID_DATE',
    ])
  })
})

describe('invoiceJournalLines', () => {
  const input = {
    clientId: 'c1',
    caseId: 'k1',
    vat: { enabled: true, rateBp: 500 },
    lines: [
      { id: 'a', description: 'أتعاب', amount: fils(10_000), revenueAccountId: 'civil' },
      { id: 'b', description: 'استشارة', amount: fils(2_000), revenueAccountId: 'consult' },
    ],
  }
  it('writes generated memos in the requested language', () => {
    expect(invoiceJournalLines(input, accounts).at(-1)?.memo).toBe('ضريبة القيمة المضافة 5%')
    expect(invoiceJournalLines({ ...input, lang: 'en' }, accounts).at(-1)?.memo).toBe('VAT 5%')
  })

  it('reports problems in both languages', () => {
    try {
      invoiceJournalLines({ ...input, lines: [] }, accounts)
      expect.unreachable()
    } catch (error) {
      const issue = (error as AccountingError).issues[0]
      expect(issue?.message.ar).toBe('الفاتورة يجب أن تحتوي على بند واحد على الأقل')
      expect(issue?.message.en).toBe('The invoice must have at least one line')
    }
  })

  it('debits the client receivable and credits revenue lines and VAT output', () => {
    const lines = invoiceJournalLines(input, accounts)
    expect(sides(lines)).toEqual([
      ['ar', 12_600, 0],
      ['civil', 0, 10_000],
      ['consult', 0, 2_000],
      ['vatOut', 0, 600],
    ])
    expect(lines[0]).toMatchObject({ clientId: 'c1', caseId: 'k1' })
    expect(entryTotals(lines).isBalanced).toBe(true)
  })
  it('omits the VAT line when VAT is off and rejects non-revenue accounts', () => {
    expect(
      invoiceJournalLines({ ...input, vat: { enabled: false, rateBp: 500 } }, accounts),
    ).toHaveLength(3)
    const bad = {
      ...input,
      lines: [{ id: 'x', description: 'x', amount: fils(5), revenueAccountId: 'bank' }],
    }
    expect(codesOf(() => invoiceJournalLines(bad, accounts))).toEqual(['WRONG_ACCOUNT_KIND'])
  })
})

describe('receiptJournalLines', () => {
  it('allocates to invoices and books any excess as payment on account', () => {
    const lines = receiptJournalLines(
      {
        purpose: 'fees',
        clientId: 'c1',
        amount: fils(5_000),
        depositAccountId: 'bank',
        allocations: [{ invoiceId: 'i1', caseId: 'k1', amount: fils(4_000) }],
      },
      accounts,
    )
    expect(sides(lines)).toEqual([
      ['bank', 5_000, 0],
      ['ar', 0, 4_000],
      ['ar', 0, 1_000],
    ])
    expect(lines[1]).toMatchObject({ clientId: 'c1', caseId: 'k1' })
  })
  it('never collects fees into the trust bank, nor trust into the firm bank', () => {
    const base = { clientId: 'c1', amount: fils(100), allocations: [] }
    expect(
      codesOf(() =>
        receiptJournalLines({ ...base, purpose: 'fees', depositAccountId: 'trustBank' }, accounts),
      ),
    ).toEqual(['WRONG_ACCOUNT_KIND'])
    expect(
      codesOf(() =>
        receiptJournalLines({ ...base, purpose: 'trust', depositAccountId: 'bank' }, accounts),
      ),
    ).toEqual(['WRONG_ACCOUNT_KIND'])
    expect(
      sides(
        receiptJournalLines({ ...base, purpose: 'trust', depositAccountId: 'trustBank' }, accounts),
      ),
    ).toEqual([
      ['trustBank', 100, 0],
      ['trust', 0, 100],
    ])
  })
  it('rejects allocations above the receipt amount', () => {
    expect(
      codesOf(() =>
        receiptJournalLines(
          {
            purpose: 'fees',
            clientId: 'c1',
            amount: fils(100),
            depositAccountId: 'cash',
            allocations: [{ invoiceId: 'i', amount: fils(150) }],
          },
          accounts,
        ),
      ),
    ).toEqual(['ALLOCATION_EXCEEDS_AMOUNT'])
  })
})

describe('paymentJournalLines', () => {
  it('office expense splits recoverable input VAT', () => {
    expect(
      sides(
        paymentJournalLines(
          {
            kind: 'office_expense',
            amount: fils(1_050),
            vatAmount: fils(50),
            payFromAccountId: 'bank',
            debitAccountId: 'rent',
          },
          accounts,
        ),
      ),
    ).toEqual([
      ['rent', 1_000, 0],
      ['vatIn', 50, 0],
      ['bank', 0, 1_050],
    ])
  })
  it('court fees: (a) from the client trust via the trust bank, (b) charged to the client receivable from firm money', () => {
    expect(
      sides(
        paymentJournalLines(
          {
            kind: 'court_fee_trust',
            amount: fils(300),
            payFromAccountId: 'trustBank',
            clientId: 'c1',
          },
          accounts,
        ),
      ),
    ).toEqual([
      ['trust', 300, 0],
      ['trustBank', 0, 300],
    ])
    expect(
      sides(
        paymentJournalLines(
          {
            kind: 'court_fee_receivable',
            amount: fils(300),
            payFromAccountId: 'cash',
            clientId: 'c1',
          },
          accounts,
        ),
      ),
    ).toEqual([
      ['ar', 300, 0],
      ['cash', 0, 300],
    ])
  })
  it('refuses to mix money: trust kinds must use the trust bank, firm kinds must not', () => {
    expect(
      codesOf(() =>
        paymentJournalLines(
          { kind: 'trust_refund', amount: fils(1), payFromAccountId: 'bank', clientId: 'c1' },
          accounts,
        ),
      ),
    ).toEqual(['WRONG_ACCOUNT_KIND'])
    expect(
      codesOf(() =>
        paymentJournalLines(
          {
            kind: 'office_expense',
            amount: fils(1),
            payFromAccountId: 'trustBank',
            debitAccountId: 'rent',
          },
          accounts,
        ),
      ),
    ).toEqual(['WRONG_ACCOUNT_KIND'])
  })
  it('partner drawing debits the partner current account', () => {
    expect(
      sides(
        paymentJournalLines(
          {
            kind: 'partner_drawing',
            amount: fils(500),
            payFromAccountId: 'bank',
            debitAccountId: 'owner',
            partnerId: 'p1',
          },
          accounts,
        ),
      ),
    ).toEqual([
      ['owner', 500, 0],
      ['bank', 0, 500],
    ])
  })
})

it('invoicePaymentState', () => {
  expect(invoicePaymentState(fils(100), fils(0))).toBe('unpaid')
  expect(invoicePaymentState(fils(100), fils(40))).toBe('partial')
  expect(invoicePaymentState(fils(100), fils(100))).toBe('paid')
})
