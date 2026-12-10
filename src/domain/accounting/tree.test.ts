import { describe, expect, it } from 'vitest'
import {
  accountIdsUnderTag,
  buildAccountTree,
  deactivationIssues,
  descendantIds,
  flattenTree,
  indexAccounts,
  isUnderTag,
  suggestChildCode,
  validateAccount,
} from './tree'
import { accounts } from './test-fixtures'

const byId = indexAccounts(accounts)
const find = (id: string) => {
  const a = byId.get(id)
  if (!a) throw new Error(id)
  return a
}

describe('tree', () => {
  it('builds a code-ordered tree and flattens depth-first', () => {
    const tree = buildAccountTree(accounts)
    expect(tree.map((n) => n.account.code)).toEqual(['1', '2', '3', '4', '5'])
    const flat = flattenTree(tree)
    expect(flat.slice(0, 6).map((r) => [r.account.code, r.depth])).toEqual([
      ['1', 0],
      ['11', 1],
      ['1101', 2],
      ['12', 1],
      ['13', 1],
      ['14', 1],
    ])
    expect(flat.find((r) => r.account.id === 'bank')?.path).toEqual(['assets', 'banks'])
  })

  it('finds descendants and tags', () => {
    expect([...descendantIds(accounts, 'assets')].sort()).toEqual(
      ['ar', 'bank', 'banks', 'cash', 'trustBank', 'vatIn'].sort(),
    )
    expect(isUnderTag(find('bank'), byId, 'bank')).toBe(true)
    expect(isUnderTag(find('cash'), byId, 'bank')).toBe(false)
    expect([...accountIdsUnderTag(accounts, 'bank')].sort()).toEqual(['bank', 'banks'])
  })

  it('suggests child codes', () => {
    expect(suggestChildCode(find('assets'), accounts)).toBe('16')
    expect(suggestChildCode(find('banks'), accounts)).toBe('1102')
    expect(suggestChildCode(find('rent'), [])).toBe('5201')
  })
})

describe('validateAccount', () => {
  it('accepts a proper child', () => {
    expect(
      validateAccount({ code: '1102', name: 'بنك ٢', type: 'asset', parentId: 'banks' }, accounts),
    ).toEqual([])
  })
  it('flags duplicate / non-numeric / wrong prefix / type mismatch / non-group parent', () => {
    const codes = (d: Parameters<typeof validateAccount>[0]) =>
      validateAccount(d, accounts).map((i) => i.code)
    expect(codes({ code: '1101', name: 'x', type: 'asset', parentId: 'banks' })).toContain(
      'DUPLICATE_CODE',
    )
    expect(codes({ code: '11a', name: 'x', type: 'asset', parentId: 'banks' })).toContain(
      'INVALID_CODE',
    )
    expect(codes({ code: '1201', name: 'x', type: 'asset', parentId: 'banks' })).toContain(
      'CODE_NOT_UNDER_PARENT',
    )
    expect(codes({ code: '1102', name: 'x', type: 'expense', parentId: 'banks' })).toContain(
      'TYPE_MISMATCH',
    )
    expect(codes({ code: '1301', name: 'x', type: 'asset', parentId: 'ar' })).toContain(
      'PARENT_NOT_GROUP',
    )
    expect(codes({ code: '6', name: 'x', type: 'asset', parentId: null })).toContain(
      'TYPE_MISMATCH',
    )
  })
  it('prevents moving an account under its own descendant', () => {
    expect(
      validateAccount(
        { id: 'assets', code: '1101', name: 'x', type: 'asset', parentId: 'banks' },
        accounts,
      ).map((i) => i.code),
    ).toContain('PARENT_NOT_GROUP')
  })
})

describe('deactivation', () => {
  it('blocks system accounts, balances and active children', () => {
    expect(deactivationIssues(find('bank'), accounts, false)).toEqual([])
    expect(deactivationIssues(find('cash'), accounts, false).map((i) => i.code)).toEqual([
      'SYSTEM_ACCOUNT',
    ])
    expect(deactivationIssues(find('rent'), accounts, true).map((i) => i.code)).toEqual([
      'HAS_BALANCE',
    ])
    expect(deactivationIssues(find('exp'), accounts, false).map((i) => i.code)).toEqual([
      'HAS_ACTIVE_CHILDREN',
    ])
  })
})
