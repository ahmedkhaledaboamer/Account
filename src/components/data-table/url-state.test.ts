import { describe, expect, it } from 'vitest'
import {
  compactSearch,
  filtersFromParam,
  filtersToParam,
  sortingFromParam,
  sortingToParam,
  tableSearchSchema,
} from './url-state'

describe('table url state', () => {
  it('round-trips sorting', () => {
    const sorting = [
      { id: 'date', desc: true },
      { id: 'number', desc: false },
    ]
    expect(sortingToParam(sorting)).toBe('date.desc,number.asc')
    expect(sortingFromParam('date.desc,number.asc')).toEqual(sorting)
    expect(sortingFromParam(undefined)).toEqual([])
    expect(sortingToParam([])).toBeUndefined()
  })

  it('round-trips faceted filters and drops non-array filters', () => {
    expect(
      filtersToParam([
        { id: 'status', value: ['draft', 'sent'] },
        { id: 'x', value: 'text' },
      ]),
    ).toEqual({
      status: ['draft', 'sent'],
    })
    expect(filtersFromParam({ status: ['draft'], empty: [] })).toEqual([
      { id: 'status', value: ['draft'] },
    ])
  })

  it('validates and sanitizes bad params', () => {
    expect(tableSearchSchema.parse({ page: -3, size: 'abc', q: 'x' })).toEqual({ q: 'x' })
  })

  it('compacts empty values', () => {
    expect(compactSearch({ q: '', page: 2, sort: undefined })).toEqual({ page: 2 })
  })
})
