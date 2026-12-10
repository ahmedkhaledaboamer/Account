import { Link, useRouterState } from '@tanstack/react-router'
import { ChevronRightIcon } from 'lucide-react'
import { t } from '@/lib/i18n'
import { usePageTitle } from '@/lib/use-document-title'
import { cn } from '@/lib/utils'
import { navLocation } from './nav'

/**
 * Section › page › record, from the sidebar sections and the page's own title. The section
 * name shows only on very wide screens (screen readers always get it), so the page and
 * record names keep their room next to the search box.
 */
export function Breadcrumbs({ className }: { className?: string }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const pageTitle = usePageTitle()
  const location = navLocation(pathname)
  if (!location) return null
  const { group, item, nested } = location
  const isHome = item.to === '/'

  return (
    <nav aria-label={t('مسار التنقل', 'Breadcrumb')} className={cn('min-w-0', className)}>
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {!isHome && (
          <>
            <li className="sr-only shrink-0 text-muted-foreground 2xl:not-sr-only">{t(group)}</li>
            <Separator className="hidden 2xl:block" />
          </>
        )}
        <li className={cn('min-w-0', nested ? 'shrink-0' : 'truncate')}>
          {nested ? (
            <Link
              to={item.to}
              className="rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {t(item.label)}
            </Link>
          ) : (
            <span aria-current="page" className="font-medium">
              {t(item.label)}
            </span>
          )}
        </li>
        {nested && pageTitle && (
          <>
            <Separator />
            <li aria-current="page" title={pageTitle} className="min-w-0 truncate font-medium">
              <bdi>{pageTitle}</bdi>
            </li>
          </>
        )}
      </ol>
    </nav>
  )
}

function Separator({ className }: { className?: string }) {
  return (
    <li aria-hidden className={cn('shrink-0 text-muted-foreground/60', className)}>
      <ChevronRightIcon className="size-3.5 rtl:rotate-180" />
    </li>
  )
}
