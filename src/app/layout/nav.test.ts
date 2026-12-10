import { describe, expect, it } from 'vitest'
import { navLocation } from './nav'

describe('navLocation', () => {
  it('finds the section of list and nested pages', () => {
    expect(navLocation('/invoices')).toMatchObject({ item: { to: '/invoices' }, nested: false })
    expect(navLocation('/invoices/abc/edit')).toMatchObject({
      item: { to: '/invoices' },
      nested: true,
    })
    expect(navLocation('/reports/aging/')).toMatchObject({ item: { to: '/reports' }, nested: true })
  })

  it('matches the dashboard only exactly, and knows the profile page', () => {
    expect(navLocation('/')).toMatchObject({ item: { to: '/' }, nested: false })
    expect(navLocation('/profile')?.group.en).toBe('Account')
    expect(navLocation('/nowhere')).toBeNull()
  })
})
