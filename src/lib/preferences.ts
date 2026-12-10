/**
 * Tiny UI preferences store (Zustand, persisted). NOT for server/domain data —
 * that lives in TanStack Query.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { FormatStyle } from './format'
import type { Lang } from './i18n-text'

export type ThemePreference = 'light' | 'dark' | 'system'

export interface PreferencesState {
  /** Light by default; dark or "system" (follow the device) only when the user picks them. */
  theme: ThemePreference
  /** UI language: Arabic (RTL, default) or English (LTR). */
  language: Lang
  sidebarCollapsed: boolean
  setTheme: (theme: ThemePreference) => void
  setLanguage: (language: Lang) => void
  toggleLanguage: () => void
  toggleSidebar: () => void
}

/**
 * Upgrades preferences saved by older versions. v3 added the language; v4 dropped the
 * Arabic-Indic digits option (always Latin now); v5 made light the default. Before v5
 * "system" was only ever the default, so it becomes light (index.html's pre-paint script
 * applies the same rule).
 */
export function migratePreferences(persisted: unknown, version: number): PreferencesState {
  const state = { ...(persisted ?? {}) } as Partial<PreferencesState> & { digits?: unknown }
  if (version < 3) state.language = 'ar'
  if (version < 5 && (state.theme ?? 'system') === 'system') state.theme = 'light'
  delete state.digits
  return state as PreferencesState
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'light',
      language: 'ar',
      sidebarCollapsed: false,
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      toggleLanguage: () => set((s) => ({ language: s.language === 'ar' ? 'en' : 'ar' })),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    {
      name: 'ui-preferences', // also read by the pre-paint script in index.html
      version: 5,
      migrate: migratePreferences,
      partialize: ({ theme, language, sidebarCollapsed }) => ({
        theme,
        language,
        sidebarCollapsed,
      }),
    },
  ),
)

/**
 * Locale style for Intl formatting: Arabic with Latin digits (123, as on UAE business
 * documents) or English.
 */
export function useFormatStyle(): FormatStyle {
  return usePreferences((s) => (s.language === 'en' ? 'en' : 'latn'))
}

/** Same as useFormatStyle, outside React. */
export function getFormatStyle(): FormatStyle {
  return usePreferences.getState().language === 'en' ? 'en' : 'latn'
}
