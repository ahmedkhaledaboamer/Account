import type * as React from 'react'
import { useDocumentTitle } from '@/lib/use-document-title'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: React.ReactNode
  description?: React.ReactNode
  /** Primary actions, rendered at the inline end (left in RTL). */
  actions?: React.ReactNode
  /** Optional breadcrumbs / back link rendered above the title. */
  eyebrow?: React.ReactNode
  className?: string
  /** Browser tab title; defaults to `title` when it is plain text. */
  documentTitle?: string
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
  documentTitle,
}: PageHeaderProps) {
  useDocumentTitle(documentTitle ?? (typeof title === 'string' ? title : undefined))
  return (
    <header className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0 space-y-1">
        {eyebrow && <div className="text-sm text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
