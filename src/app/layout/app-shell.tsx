import { useRouterState } from '@tanstack/react-router'
import { useEffect, useRef, type ReactNode } from 'react'
import { usePreferences } from '@/lib/preferences'
import { Sidebar } from './sidebar'
import { TopLoadingBar } from './top-loading-bar'
import { Topbar } from './topbar'
import { t } from '@/lib/i18n'

export function AppShell({ children }: { children: ReactNode }) {
  const collapsed = usePreferences((s) => s.sidebarCollapsed)
  const toggleSidebar = usePreferences((s) => s.toggleSidebar)

  // After a page change, move focus to <main> (unless the new page already focused
  // something inside it, e.g. an autofocus field) so keyboard and screen-reader users
  // start at the new content instead of the link they activated.
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const main = document.getElementById('main')
    if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true })
  }, [pathname])

  // Ctrl/⌘+B toggles the sidebar (common editor convention).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleSidebar()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleSidebar])

  return (
    <div className="flex min-h-dvh">
      <TopLoadingBar />
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t('تخطي إلى المحتوى', 'Skip to content')}
      </a>
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main
          id="main"
          tabIndex={-1}
          className="print-area mx-auto w-full max-w-[1400px] flex-1 p-4 outline-none lg:p-6"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
