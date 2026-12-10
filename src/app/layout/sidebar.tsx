import { Link } from '@tanstack/react-router'
import { PanelRightCloseIcon, PanelRightOpenIcon } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usePreferences } from '@/lib/preferences'
import { cn } from '@/lib/utils'
import { getLang, t } from '@/lib/i18n'
import { BRAND } from '../brand'
import { NAV_GROUPS, type NavItem } from './nav'

interface SidebarNavProps {
  collapsed?: boolean
  onNavigate?: () => void
}

function NavLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem
  collapsed: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  const link = (
    <Link
      to={item.to}
      onClick={onNavigate}
      activeOptions={{ exact: item.to === '/' }}
      className={cn(
        'group flex h-9 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-primary focus-visible:outline-none',
        'data-[status=active]:bg-sidebar-accent data-[status=active]:font-medium data-[status=active]:text-sidebar-accent-foreground',
        collapsed && 'justify-center px-0',
      )}
      aria-label={collapsed ? t(item.label) : undefined}
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn(
              'size-4 shrink-0',
              isActive
                ? 'text-sidebar-primary'
                : 'text-sidebar-muted group-hover:text-sidebar-foreground',
              item.tone === 'trust' && 'text-trust',
            )}
            aria-hidden="true"
          />
          {!collapsed && <span className="truncate">{t(item.label)}</span>}
          {isActive && !collapsed && (
            <span className="ms-auto h-4 w-1 rounded-full bg-sidebar-primary" aria-hidden="true" />
          )}
        </>
      )}
    </Link>
  )

  if (!collapsed) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side={getLang() === 'ar' ? 'left' : 'right'}>{t(item.label)}</TooltipContent>
    </Tooltip>
  )
}

export function SidebarBrand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div
      className={cn(
        'flex h-14 items-center gap-3 border-b border-sidebar-border px-4',
        collapsed && 'justify-center px-0',
      )}
    >
      <img
        src={BRAND.logoUrl}
        alt=""
        className="size-9 shrink-0 rounded-full bg-white object-contain p-0.5 ring-1 ring-sidebar-primary/40"
      />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">
            {t(BRAND.shortName)}
          </p>
          <p className="truncate text-xs text-sidebar-muted">{t(BRAND.tagline)}</p>
        </div>
      )}
    </div>
  )
}

export function SidebarNav({ collapsed = false, onNavigate }: SidebarNavProps) {
  return (
    <nav
      aria-label={t('القائمة الرئيسية', 'Main menu')}
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
    >
      {NAV_GROUPS.map((group) => (
        <div key={t(group.label)} className="space-y-1">
          {!collapsed ? (
            <p className="px-3 pb-1 text-xs font-medium text-sidebar-muted">{t(group.label)}</p>
          ) : (
            <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" aria-hidden="true" />
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink item={item} collapsed={collapsed} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/** Collapse / expand control at the foot of the desktop sidebar (also Ctrl+B). */
function SidebarCollapseButton({ collapsed }: { collapsed: boolean }) {
  const toggle = usePreferences((s) => s.toggleSidebar)
  const label = collapsed
    ? t('توسيع القائمة الجانبية', 'Expand sidebar')
    : t('طي القائمة الجانبية', 'Collapse sidebar')
  const Icon = collapsed ? PanelRightOpenIcon : PanelRightCloseIcon
  const button = (
    <button
      type="button"
      onClick={toggle}
      aria-label={collapsed ? label : undefined}
      aria-keyshortcuts="Control+B"
      className={cn(
        'group flex h-9 w-full items-center gap-3 rounded-md px-3 text-sm text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-primary focus-visible:outline-none',
        collapsed && 'justify-center px-0',
      )}
    >
      <Icon className="size-4 shrink-0 ltr:-scale-x-100" aria-hidden="true" />
      {!collapsed && (
        <>
          <span className="truncate">{label}</span>
          <kbd
            dir="ltr"
            className="ms-auto rounded border border-sidebar-border px-1.5 font-sans text-[11px] leading-5 text-sidebar-muted"
          >
            Ctrl B
          </kbd>
        </>
      )}
    </button>
  )
  return (
    <div className="border-t border-sidebar-border p-3">
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent side={getLang() === 'ar' ? 'left' : 'right'}>
            {label} <span dir="ltr">(Ctrl+B)</span>
          </TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
    </div>
  )
}

/** Desktop sidebar (≥ lg). On smaller screens the same nav renders inside a Sheet. */
export function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <aside
      className={cn(
        'no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-e border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex',
        // light scrollbar thumb on the dark sidebar
        '[--scrollbar-thumb:color-mix(in_oklab,var(--sidebar-foreground)_28%,transparent)]',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      <SidebarBrand collapsed={collapsed} />
      <SidebarNav collapsed={collapsed} />
      <SidebarCollapseButton collapsed={collapsed} />
    </aside>
  )
}
