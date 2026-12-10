import { useIsFetching, useIsMutating } from '@tanstack/react-query'
import { useRouterState } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** Don't show the bar for work that finishes faster than this (no flashing). */
const SHOW_DELAY_MS = 150
/** How often the bar creeps forward while work is in flight. */
const TRICKLE_MS = 300
/** How long the full bar stays before it fades out. */
const DONE_MS = 250

interface BarState {
  visible: boolean
  /** 0–1 */
  progress: number
  /** Jump without animating (when restarting from the end). */
  instant: boolean
}

/**
 * Thin bar along the top edge of the window while a page or its data loads: route
 * changes, queries and saves. Progress is simulated: it creeps toward 90% and
 * completes when everything settles. Grows from the start edge (right in Arabic).
 */
export function TopLoadingBar() {
  const navigating = useRouterState({ select: (s) => s.status === 'pending' })
  const fetching = useIsFetching()
  const mutating = useIsMutating()
  const busy = navigating || fetching + mutating > 0
  const [bar, setBar] = useState<BarState>({ visible: false, progress: 0, instant: true })

  useEffect(() => {
    if (busy) {
      const show = setTimeout(
        () =>
          setBar((b) =>
            b.visible && b.progress < 1 ? b : { visible: true, progress: 0.1, instant: true },
          ),
        SHOW_DELAY_MS,
      )
      const trickle = setInterval(
        () =>
          setBar((b) =>
            b.visible && b.progress < 1
              ? { visible: true, progress: b.progress + (0.9 - b.progress) * 0.15, instant: false }
              : b,
          ),
        TRICKLE_MS,
      )
      return () => {
        clearTimeout(show)
        clearInterval(trickle)
      }
    }
    const finish = setTimeout(
      () => setBar((b) => (b.visible ? { visible: true, progress: 1, instant: false } : b)),
      0,
    )
    const hide = setTimeout(
      () => setBar((b) => (b.visible ? { ...b, visible: false, instant: false } : b)),
      DONE_MS,
    )
    return () => {
      clearTimeout(finish)
      clearTimeout(hide)
    }
  }, [busy])

  return (
    <div
      role="progressbar"
      aria-label={t('جارٍ التحميل', 'Loading')}
      aria-hidden={!bar.visible}
      className="no-print pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]"
    >
      <div
        className={cn(
          'h-full rounded-e-full bg-sidebar-primary shadow-[0_0_8px] shadow-sidebar-primary/70',
          bar.instant ? 'transition-none' : 'transition-[width,opacity] duration-300 ease-out',
          bar.visible ? 'opacity-100' : 'opacity-0',
        )}
        style={{ width: `${bar.progress * 100}%` }}
      />
    </div>
  )
}
