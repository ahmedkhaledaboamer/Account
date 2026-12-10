import { displayName } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { initialsOf } from '../lib'
import type { User } from '../types'

/** Initials on the brand gradient (decorative: the name is always shown or labelled nearby). */
export function UserAvatar({
  user,
  className,
}: {
  user: Pick<User, 'name' | 'nameEn'>
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-hero-from to-hero-to text-xs font-semibold text-white ring-2 ring-sidebar-primary/50 select-none',
        className,
      )}
    >
      {initialsOf(displayName(user))}
    </span>
  )
}
