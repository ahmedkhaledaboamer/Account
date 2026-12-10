import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('quotes commas, quotes and newlines; empties null', () => {
    expect(
      toCsv(
        ['أ', 'ب'],
        [
          ['a,b', 'say "hi"'],
          [null, 1.5],
          ['x\ny', undefined],
        ],
      ),
    ).toBe('أ,ب\r\n"a,b","say ""hi"""\r\n,1.5\r\n"x\ny",')
  })
})
