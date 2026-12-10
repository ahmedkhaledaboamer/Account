import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { FileQuestionIcon, HomeIcon } from 'lucide-react'
import { useEffect } from 'react'
import { EmptyState } from '@/components/common/empty-state'
import { ErrorState } from '@/components/common/error-state'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { t } from '@/lib/i18n'

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  const queryErrorResetBoundary = useQueryErrorResetBoundary()

  useEffect(() => {
    queryErrorResetBoundary.reset()
  }, [queryErrorResetBoundary])

  if (import.meta.env.DEV) console.error(error)

  return (
    <ErrorState
      title={t('حدث خطأ أثناء عرض هذه الصفحة', 'Something went wrong while showing this page')}
      error={error}
      onRetry={() => {
        reset()
        void router.invalidate()
      }}
    />
  )
}

export function NotFound() {
  return (
    <EmptyState
      icon={FileQuestionIcon}
      title={t('الصفحة غير موجودة', 'Page not found')}
      description={t(
        'ربما تم نقل الصفحة أو أن الرابط غير صحيح.',
        'The page may have moved, or the link is wrong.',
      )}
      action={
        <Button asChild variant="outline">
          <Link to="/">
            <HomeIcon />
            {t('العودة للرئيسية', 'Back to dashboard')}
          </Link>
        </Button>
      }
    />
  )
}

export function RoutePending() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={t('جارٍ التحميل', 'Loading')}>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
