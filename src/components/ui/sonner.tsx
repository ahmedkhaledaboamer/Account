import { Toaster as Sonner, type ToasterProps } from 'sonner'
import type * as React from 'react'
import { dirOf, useLang } from '@/lib/i18n'
import { useResolvedTheme } from '@/lib/theme'

/** Toast host: follows the app theme and reading direction (bottom-left in Arabic, bottom-right in English). */
function Toaster(props: ToasterProps) {
  const theme = useResolvedTheme()
  const lang = useLang()
  return (
    <Sonner
      dir={dirOf(lang)}
      theme={theme}
      position={lang === 'ar' ? 'bottom-left' : 'bottom-right'}
      richColors
      closeButton
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          fontFamily: 'var(--font-sans)',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
