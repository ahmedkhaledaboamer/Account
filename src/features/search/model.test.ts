import { describe, expect, it } from 'vitest'
import { scoreDoc, searchDocs } from './model'
import type { SearchDoc } from './types'

const doc = (
  key: string,
  group: SearchDoc['group'],
  title: string,
  extra: Partial<SearchDoc> = {},
): SearchDoc => ({ key, group, title, target: { kind: 'path', to: '/' }, ...extra })

const ahmed = doc('c1', 'clients', 'أحمد خالد المنصوري', {
  keywords: ['Ahmed Khalid Al Mansouri', 'CL-0002'],
})
const nour = doc('c2', 'clients', 'شركة النور للتجارة', {
  keywords: ['Al Nour Trading LLC', '+971 50 111 2233'],
})
const docs: SearchDoc[] = [
  ahmed,
  nour,
  doc('i1', 'invoices', 'INV-2026-0001', { subtitle: 'شركة النور للتجارة' }),
  doc('i2', 'invoices', 'INV-2026-0002', { subtitle: 'أحمد خالد المنصوري' }),
  doc('p1', 'pages', 'Invoices'),
]

describe('scoreDoc', () => {
  it('ignores hamza, taa marbuta and case', () => {
    expect(scoreDoc(ahmed, 'احمد')).toBe(3)
    expect(scoreDoc(nour, 'تجارة')).toBeGreaterThan(0)
    expect(scoreDoc(ahmed, 'AHMED')).toBe(1)
  })

  it('needs every query word somewhere in the document', () => {
    expect(scoreDoc(ahmed, 'احمد المنصوري')).toBe(2)
    expect(scoreDoc(ahmed, 'احمد النور')).toBe(0)
  })

  it('ranks a word start above a match inside the text', () => {
    expect(scoreDoc(nour, 'النور')).toBe(2)
    expect(scoreDoc(nour, '111')).toBe(1)
  })
})

describe('searchDocs', () => {
  it('groups in the given order, best first, with a cap per group', () => {
    const groups = searchDocs(docs, 'inv', { order: ['pages', 'invoices'], perGroup: 1 })
    expect(groups.map((g) => g.group)).toEqual(['pages', 'invoices'])
    expect(groups[1]?.items.map((d) => d.key)).toEqual(['i1'])
  })

  it('finds records by a related name', () => {
    const groups = searchDocs(docs, 'المنصوري', { order: ['clients', 'invoices'] })
    expect(groups.flatMap((g) => g.items.map((d) => d.key))).toEqual(['c1', 'i2'])
  })

  it('returns nothing for a blank query', () => {
    expect(searchDocs(docs, '  ', { order: ['clients'] })).toEqual([])
  })
})
