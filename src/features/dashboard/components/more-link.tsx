import { ArrowRightIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { DashboardLinkComponent, DashboardTarget } from '../types'

/** "Open the full report" link at the foot of a dashboard card. */
export function MoreLink({
  LinkComponent,
  destination,
  inverted,
  children,
}: {
  LinkComponent: DashboardLinkComponent
  destination: DashboardTarget
  /** On the dark brand surface. */
  inverted?: boolean
  children: ReactNode
}) {
  return (
    <LinkComponent
      destination={destination}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        inverted ? 'text-white/85 hover:text-white' : 'text-primary',
      )}
    >
      {children}
      <ArrowRightIcon className="size-3.5 rtl:rotate-180" aria-hidden />
    </LinkComponent>
  )
}
