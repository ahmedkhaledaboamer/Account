import type * as React from 'react'
import { AlertTriangleIcon, RotateCcwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { t } from '@/lib/i18n'

interface ErrorStateProps {
  title?: React.ReactNode
  error?: unknown
  onRetry?: () => void
  className?: string
}

export function ErrorState({
  title = t('تعذّر تحميل البيانات', "Couldn't load the data"),
  error,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-6 py-10 text-center',
        className,
      )}
    >
      <AlertTriangleIcon className="size-8 text-destructive" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        {error !== undefined && (
          <p className="max-w-md text-sm break-words text-muted-foreground">
            {getErrorMessage(error)}
          </p>
        )}
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcwIcon />
          {t('إعادة المحاولة', 'Try again')}
        </Button>
      )}
    </div>
  )
}
