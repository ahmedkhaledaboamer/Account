import { useEffect } from 'react'
import { create } from 'zustand'
import { APP_TITLE, t } from './i18n'

/** The current page's own title (for the breadcrumb's last step). */
const usePageTitleStore = create<{ title?: string }>(() => ({}))

export function usePageTitle(): string | undefined {
  return usePageTitleStore((s) => s.title)
}

/**
 * Sets the browser tab title for the current page. Screen readers announce the new
 * title after client-side navigation, so every page should set one (PageHeader does).
 * The suffix is the app name in the current language.
 */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    const base = t(APP_TITLE)
    document.title = title ? `${title} · ${base}` : base
    usePageTitleStore.setState({ title })
    return () => {
      document.title = base
      usePageTitleStore.setState({ title: undefined })
    }
  }, [title])
}
