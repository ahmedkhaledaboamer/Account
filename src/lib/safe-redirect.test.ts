import { describe, expect, it } from 'vitest'
import { isSafeRedirect } from './safe-redirect'

describe('isSafeRedirect', () => {
  it('accepts paths inside the app', () => {
    expect(isSafeRedirect('/')).toBe(true)
    expect(isSafeRedirect('/invoices')).toBe(true)
    expect(isSafeRedirect('/invoices?status=draft#top')).toBe(true)
    expect(isSafeRedirect('/clients/cl_1?tab=trust')).toBe(true)
  })

  it('rejects anything that leaves the app', () => {
    for (const path of [
      '',
      'invoices',
      'https://evil.example',
      'javascript:alert(1)',
      '//evil.example',
      '/\\evil.example',
      '/\t/evil.example',
      '/\n/evil.example',
    ])
      expect(isSafeRedirect(path), JSON.stringify(path)).toBe(false)
  })
})
