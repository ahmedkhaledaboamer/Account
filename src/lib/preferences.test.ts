import { describe, expect, it } from 'vitest'
import { migratePreferences, usePreferences } from './preferences'

describe('preferences', () => {
  it('starts in the light theme', () => {
    expect(usePreferences.getState().theme).toBe('light')
  })

  it('turns the old default "system" into light and keeps a chosen dark theme', () => {
    expect(
      migratePreferences({ theme: 'system', language: 'en', sidebarCollapsed: false }, 4),
    ).toEqual({
      theme: 'light',
      language: 'en',
      sidebarCollapsed: false,
    })
    expect(
      migratePreferences({ theme: 'dark', language: 'ar', sidebarCollapsed: true }, 4),
    ).toMatchObject({
      theme: 'dark',
    })
    // From v5 on, "system" is a real choice and stays.
    expect(
      migratePreferences({ theme: 'system', language: 'ar', sidebarCollapsed: false }, 5),
    ).toMatchObject({
      theme: 'system',
    })
  })
})
