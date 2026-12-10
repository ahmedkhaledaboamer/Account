import { useEffect, useSyncExternalStore } from 'react'
import { usePreferences } from './preferences'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function subscribeSystemTheme(callback: () => void) {
  const mql = window.matchMedia(DARK_QUERY)
  mql.addEventListener('change', callback)
  return () => mql.removeEventListener('change', callback)
}

function useSystemPrefersDark(): boolean {
  return useSyncExternalStore(
    subscribeSystemTheme,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  )
}

/** The effective theme after resolving "system". */
export function useResolvedTheme(): 'light' | 'dark' {
  const theme = usePreferences((s) => s.theme)
  const systemDark = useSystemPrefersDark()
  return theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
}

/** Keeps the `dark` class on <html> in sync with the preference. Mount once. */
export function useApplyTheme(): void {
  const resolved = useResolvedTheme()
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolved === 'dark')
    root.style.colorScheme = resolved
  }, [resolved])
}
