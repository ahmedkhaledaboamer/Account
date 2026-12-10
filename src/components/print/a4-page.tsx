import type * as React from 'react'
import { cn } from '@/lib/utils'
import { dirOf, useLang } from '@/lib/i18n'

/**
 * A4 sheet (210mm × 297mm) for print views. On screen it looks like paper;
 * when printing, the app shell is hidden (.no-print) and @page sets margins.
 * Document templates (invoice, receipt…) compose this; it follows the UI language.
 */
export function A4Page({ className, children, ...props }: React.ComponentProps<'article'>) {
  const lang = useLang()
  return (
    <article
      lang={lang}
      dir={dirOf(lang)}
      className={cn(
        'print-area mx-auto w-full max-w-[210mm] bg-white p-[12mm] text-[11pt] text-black shadow-md ring-1 ring-black/5 print:max-w-none print:p-0 print:shadow-none print:ring-0',
        'min-h-[297mm] print:min-h-0',
        className,
      )}
      {...props}
    >
      {children}
    </article>
  )
}
