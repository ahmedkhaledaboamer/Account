import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { CalendarRangeIcon, MenuIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useFirmSettings } from '@/features/settings'
import { fiscalYearRange, todayISO, yearOf } from '@/lib/dates'
import { t } from '@/lib/i18n'
import { useFormat } from '@/lib/use-format'
import { Breadcrumbs } from './breadcrumbs'
import { GlobalSearch } from './global-search'
import { CREATE_ITEMS } from './nav'
import { LanguageToggle, ThemeToggle } from './preference-controls'
import { SidebarBrand, SidebarNav } from './sidebar'
import { UserMenu } from './user-menu'

export function Topbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="no-print sticky top-0 z-30 border-b bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/65">
      <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
        {/* Mobile / tablet: nav in a sheet from the inline-start edge (right in RTL). */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setMobileOpen(true)}
          aria-label={t('فتح القائمة', 'Open menu')}
        >
          <MenuIcon />
        </Button>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="start"
            className="w-72 gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
          >
            <SheetTitle className="sr-only">{t('القائمة الرئيسية', 'Main menu')}</SheetTitle>
            <SheetDescription className="sr-only">
              {t('التنقل بين أقسام النظام', 'Main navigation')}
            </SheetDescription>
            <SidebarBrand />
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <Breadcrumbs className="hidden flex-1 md:flex" />

        <div className="flex flex-1 justify-end md:flex-none md:justify-center">
          <GlobalSearch className="w-9 justify-center sm:w-64 sm:justify-start lg:w-72 2xl:w-80" />
        </div>

        <div className="flex items-center justify-end gap-1 md:flex-1">
          <QuickCreate />
          <FiscalYearChip />
          <div aria-hidden className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <LanguageToggle />
          <ThemeToggle />
          <div className="ms-1">
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  )
}

/** "+" menu: the documents people create most, from anywhere. */
function QuickCreate() {
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button size="icon" className="size-8 rounded-lg" aria-label={t('إنشاء', 'Create')}>
              <PlusIcon />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{t('إنشاء مستند', 'Create a document')}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {t('إنشاء', 'Create')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {CREATE_ITEMS.map((item) => (
          <DropdownMenuItem key={String(item.to)} asChild>
            <Link to={item.to}>
              <item.icon />
              {t(item.label)}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The fiscal year every "this year" figure uses (set in Settings). */
function FiscalYearChip() {
  const f = useFormat()
  const fy = fiscalYearRange(todayISO(), useFirmSettings().data?.fiscalYearStartMonth ?? 1)
  const [startYear, endYear] = [yearOf(fy.from), yearOf(fy.to)]
  const year = (y: number) => f.number(y, { useGrouping: false })
  const label = startYear === endYear ? year(startYear) : `${year(startYear)}/${year(endYear)}`
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          to="/settings"
          className="mx-1 hidden shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none 2xl:inline-flex"
        >
          <CalendarRangeIcon className="size-3.5" aria-hidden />
          <span className="num">
            {t('السنة المالية', 'Fiscal year')} {label}
          </span>
        </Link>
      </TooltipTrigger>
      <TooltipContent>
        {f.date(fy.from)} – {f.date(fy.to)}
      </TooltipContent>
    </Tooltip>
  )
}
