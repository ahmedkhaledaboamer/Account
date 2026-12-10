import { describe, expect, it } from 'vitest'
import { fils } from '@/lib/money'
import { AccountingError } from './errors'
import {
  assertEditable,
  displayStatus,
  entryTotals,
  postEntry,
  reverseEntry,
  validateEntry,
} from './journal'
import { indexAccounts } from './tree'
import { accounts, entry, line } from './test-fixtures'

const byId = indexAccounts(accounts)
const codes = (issues: { code: string }[]) => issues.map((i) => i.code)
const draft = (lines = [line('bank', 1000, 0), line('capital', 0, 1000)]) =>
  entry('1', '2026-01-05', lines, { status: 'draft', number: null })

describe('entryTotals', () => {
  it('sums sides and detects balance', () => {
    expect(
      entryTotals([line('bank', 700, 0), line('cash', 300, 0), line('capital', 0, 1000)]),
    ).toEqual({
      debit: 1000,
      credit: 1000,
      difference: 0,
      isBalanced: true,
    })
    expect(entryTotals([line('bank', 700, 0), line('capital', 0, 1000)]).difference).toBe(-300)
    expect(entryTotals([]).isBalanced).toBe(false)
  })
})

describe('validateEntry', () => {
  it('accepts a balanced entry', () => {
    expect(validateEntry(draft(), byId)).toEqual([])
  })

  it('blocks unbalanced entries', () => {
    expect(
      codes(validateEntry(draft([line('bank', 1000, 0), line('capital', 0, 900)]), byId)),
    ).toEqual(['UNBALANCED'])
  })

  it('requires at least two lines and a memo and a valid date', () => {
    const e = { ...draft([line('bank', 0, 0)]), memo: ' ', date: '2026-13-01' }
    expect(codes(validateEntry(e, byId))).toEqual(
      expect.arrayContaining(['INVALID_DATE', 'MISSING_MEMO', 'TOO_FEW_LINES', 'LINE_EMPTY']),
    )
  })

  it('rejects lines with both sides, negatives, or fractional fils', () => {
    expect(
      codes(validateEntry(draft([line('bank', 100, 100), line('capital', 0, 0)]), byId)),
    ).toContain('LINE_BOTH_SIDES')
    expect(
      codes(validateEntry(draft([line('bank', -100, 0), line('capital', 0, -100)]), byId)),
    ).toContain('LINE_NEGATIVE')
    const fractional = draft([
      { id: 'x', accountId: 'bank', debit: 10.5 as never, credit: fils(0) },
      line('capital', 0, 10),
    ])
    expect(codes(validateEntry(fractional, byId))).toContain('LINE_NOT_INTEGER')
  })

  it('rejects group, inactive and unknown accounts', () => {
    const issues = validateEntry(
      draft([line('assets', 100, 0), line('old', 100, 0), line('nope', 0, 200)]),
      byId,
    )
    expect(codes(issues)).toEqual(['ACCOUNT_IS_GROUP', 'ACCOUNT_INACTIVE', 'ACCOUNT_NOT_FOUND'])
    expect(issues.map((i) => i.lineIndex)).toEqual([0, 1, 2])
  })

  it('requires a client on receivables lines (for the client statement)', () => {
    expect(codes(validateEntry(draft([line('ar', 500, 0), line('civil', 0, 500)]), byId))).toEqual([
      'RECEIVABLE_LINE_REQUIRES_CLIENT',
    ])
  })

  it('requires a client on client-trust lines', () => {
    expect(
      codes(validateEntry(draft([line('trustBank', 500, 0), line('trust', 0, 500)]), byId)),
    ).toEqual(['TRUST_LINE_REQUIRES_CLIENT'])
    expect(
      validateEntry(
        draft([line('trustBank', 500, 0), line('trust', 0, 500, { clientId: 'c1' })]),
        byId,
      ),
    ).toEqual([])
  })

  it('rejects a zero-total entry', () => {
    expect(
      codes(validateEntry(draft([line('bank', 0, 0), line('capital', 0, 0)]), byId)),
    ).toContain('ZERO_TOTAL')
  })
})

describe('posting', () => {
  it('posts a valid draft with number and timestamp', () => {
    const posted = postEntry(draft(), { number: 'JE-2026-0001', now: 'T', accounts: byId })
    expect(posted).toMatchObject({ status: 'posted', number: 'JE-2026-0001', postedAt: 'T' })
  })

  it('refuses to post an unbalanced draft', () => {
    const bad = draft([line('bank', 1000, 0), line('capital', 0, 1)])
    expect(() => postEntry(bad, { number: 'X', now: 'T', accounts: byId })).toThrow(AccountingError)
  })

  it('posted entries are immutable', () => {
    const posted = postEntry(draft(), { number: 'JE-2026-0001', now: 'T', accounts: byId })
    expect(() => assertEditable(posted)).toThrow(AccountingError)
    expect(() => postEntry(posted, { number: 'X', now: 'T', accounts: byId })).toThrow(/مُرحّل/)
    expect(() => assertEditable(draft())).not.toThrow()
  })
})

describe('reversal', () => {
  const original = entry('7', '2026-02-01', [
    line('bank', 1000, 0),
    line('trust', 0, 1000, { clientId: 'c1', caseId: 'k1' }),
  ])
  let n = 0
  const opts = {
    id: 'r1',
    number: 'JE-2026-0099',
    date: '2026-02-10',
    now: 'T',
    newLineId: () => `rl${++n}`,
  }

  it('swaps sides, keeps dimensions, links both entries', () => {
    const { reversal, original: updated } = reverseEntry(original, opts)
    expect(reversal.lines.map((l) => [l.accountId, l.debit, l.credit, l.clientId])).toEqual([
      ['bank', 0, 1000, undefined],
      ['trust', 1000, 0, 'c1'],
    ])
    expect(reversal).toMatchObject({
      status: 'posted',
      reversalOfId: '7',
      source: { type: 'reversal', id: '7' },
    })
    expect(updated.reversedById).toBe('r1')
    expect(updated.lines).toBe(original.lines) // original lines untouched
    expect(entryTotals(reversal.lines).isBalanced).toBe(true)
    expect(displayStatus(updated)).toBe('reversed')
    expect(displayStatus(reversal)).toBe('reversal')
  })

  it('rejects double reversal, drafts, reversal-of-reversal and back-dating', () => {
    const { reversal, original: updated } = reverseEntry(original, opts)
    expect(() => reverseEntry(updated, { ...opts, id: 'r2' })).toThrow(/من قبل/)
    expect(() => reverseEntry({ ...original, status: 'draft' }, opts)).toThrow(AccountingError)
    expect(() => reverseEntry(reversal, { ...opts, id: 'r3' })).toThrow(AccountingError)
    expect(() => reverseEntry(original, { ...opts, date: '2026-01-01' })).toThrow(/يسبق/)
  })
})
