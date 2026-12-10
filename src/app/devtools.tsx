import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { useLang } from '@/lib/i18n'

/** Dev-only devtools, lazily loaded from the root route. Kept clear of the sidebar. */
export function Devtools() {
  const corner = useLang() === 'ar' ? 'bottom-left' : 'bottom-right'
  return (
    <div className="no-print" dir="ltr">
      <TanStackRouterDevtools position={corner} />
      <ReactQueryDevtools buttonPosition={corner} />
    </div>
  )
}
