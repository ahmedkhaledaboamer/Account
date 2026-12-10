/**
 * Tiny UI preferences store (Zustand, persisted). NOT for server/domain data —
 * that lives in TanStack Query.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { FormatStyle } from './format'
import type { Lang } from './i18n-text'

export type ThemePreference = 'light' | 'dark' | 'system'

interface PreferencesState {
  theme: ThemePreference
  /** UI language: Arabic (RTL, default) or English (LTR). */
  language: Lang
  sidebarCollapsed: boolean
  setTheme: (theme: ThemePreference) => void
  setLanguage: (language: Lang) => void
  toggleLanguage: () => void
  toggleSidebar: () => void
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      language: 'ar',
      sidebarCollapsed: false,
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      toggleLanguage: () => set((s) => ({ language: s.language === 'ar' ? 'en' : 'ar' })),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    {
      name: 'ui-preferences', // also read by the pre-paint script in index.html
      version: 4,
      // v3 added the language; v4 dropped the Arabic-Indic digits option (always Latin now).
      migrate: (persisted, version) => {
        const state = { ...(persisted ?? {}) } as Partial<PreferencesState> & { digits?: unknown }
        if (version < 3) state.language = 'ar'
        delete state.digits
        return state as PreferencesState
      },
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
