import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronDownIcon, CircleUserIcon, LogOutIcon, SettingsIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { ROLE_LABELS, UserAvatar, useCurrentUser, useSignOut } from '@/features/auth'
import { displayName, t } from '@/lib/i18n'

/** Avatar button with the signed-in user's name, role and account actions. */
export function UserMenu() {
  const user = useCurrentUser()
  const signOut = useSignOut()
  const navigate = useNavigate()
  if (!user) return <Skeleton className="size-8 rounded-full" />
  const name = displayName(user)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t(`حساب المستخدم: ${name}`, `Account: ${name}`)}
          className="flex items-center gap-2 rounded-full p-0.5 transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring xl:pe-2"
        >
          <UserAvatar user={user} />
          <span className="hidden text-start leading-tight xl:block">
            <span className="block max-w-36 truncate text-sm font-medium">{name}</span>
            <span className="block text-xs text-muted-foreground">{t(ROLE_LABELS[user.role])}</span>
          </span>
          <ChevronDownIcon className="hidden size-4 text-muted-foreground xl:block" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 py-2 font-normal">
          <UserAvatar user={user} className="size-10 text-sm" />
          <span className="min-w-0">
            <span className="block truncate font-medium">{name}</span>
            <span dir="ltr" className="block truncate text-xs text-muted-foreground rtl:text-right">
              {user.email}
            </span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <CircleUserIcon />
            {t('ملفي الشخصي', 'My profile')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <SettingsIcon />
            {t('إعدادات المكتب', 'Firm settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={signOut.isPending}
          onSelect={() =>
            signOut.mutate(undefined, {
              onSuccess: () => void navigate({ to: '/login', replace: true }),
            })
          }
        >
          <LogOutIcon />
          {t('تسجيل الخروج', 'Sign out')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
