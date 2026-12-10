import { Fragment, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { QueryClientProvider, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { Direction } from 'radix-ui'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { dirOf, useLang } from '@/lib/i18n'
import { useApplyTheme } from '@/lib/theme'

function ThemeSync() {
  useApplyTheme()
  return null
}

/**
 * Applies the UI language: `<html lang dir>`, Radix reading direction, and a re-mount
 * of the whole tree on change so every `t()` (render, validators, mock API) re-reads it.
 * Cached queries are refetched because some server messages are language-dependent.
 */
function LanguageBoundary({ children }: { children: ReactNode }) {
  const lang = useLang()
  const dir = dirOf(lang)
  const queryClient = useQueryClient()
  const first = useRef(true)

  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = dir
  }, [lang, dir])

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    void queryClient.invalidateQueries()
  }, [lang, queryClient])

  return (
    <Direction.DirectionProvider dir={dir}>
      <Fragment key={lang}>{children}</Fragment>
    </Direction.DirectionProvider>
  )
}

export function AppProviders({
  queryClient,
  children,
}: {
  queryClient: QueryClient
  children: ReactNode
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageBoundary>
        <TooltipProvider delayDuration={300}>
          <ThemeSync />
          {children}
          <Toaster />
        </TooltipProvider>
      </LanguageBoundary>
    </QueryClientProvider>
  )
}
