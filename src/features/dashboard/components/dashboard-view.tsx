import type { LucideIcon } from 'lucide-react'
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  ChevronDownIcon,
  FileSignatureIcon,
  FileTextIcon,
  NotebookPenIcon,
  PlusIcon,
} from 'lucide-react'
import { PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useFirmSettings } from '@/features/settings'
import { useFormat } from '@/lib/use-format'
import type { ISODate } from '@/types'
import type { DashboardLinkComponent, NewDocumentKind } from '../types'
import { AgingCard } from './aging-card'
import { HeroCashCard } from './hero-cash-card'
import { KpiTiles } from './kpi-tiles'
import { OverdueInvoicesCard } from './overdue-invoices-card'
import { RecentActivityCard } from './recent-activity-card'
import { RevenueExpenseChart } from './revenue-expense-chart'
import { RevenueMixCard } from './revenue-mix-card'
import { TrustCard } from './trust-card'
import { getLang, L, type LocalizedText, t } from '@/lib/i18n'

export interface DashboardViewProps {
  today: ISODate
  /** Router link that understands dashboard targets (supplied by the route). */
  LinkComponent: DashboardLinkComponent
}

const NEW_ITEMS: {
  doc: NewDocumentKind
  label: LocalizedText
  icon: LucideIcon
  separatorBefore?: boolean
}[] = [
  { doc: 'invoice', label: L('فاتورة', 'Invoice'), icon: FileTextIcon },
  { doc: 'receipt', label: L('سند قبض', 'Receipt voucher'), icon: ArrowDownToLineIcon },
  { doc: 'payment', label: L('سند صرف', 'Payment voucher'), icon: ArrowUpFromLineIcon },
  { doc: 'quote', label: L('عرض سعر', 'Quote'), icon: FileSignatureIcon, separatorBefore: true },
  { doc: 'journal', label: L('قيد يومية', 'Journal entry'), icon: NotebookPenIcon },
]

export function DashboardView({ today, LinkComponent }: DashboardViewProps) {
  const f = useFormat()
  const settings = useFirmSettings()

  return (
    <>
      <PageHeader
        eyebrow={
          settings.data &&
          (getLang() === 'en' ? settings.data.nameEn || settings.data.nameAr : settings.data.nameAr)
        }
        title={t('لوحة التحكم', 'Dashboard')}
        description={f.date(today, 'long')}
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <PlusIcon />
                {t('إنشاء', 'Create')}
                <ChevronDownIcon className="opacity-70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {NEW_ITEMS.map((item) => (
                <div key={item.doc}>
                  {item.separatorBefore && <DropdownMenuSeparator />}
                  <DropdownMenuItem asChild>
                    <LinkComponent destination={{ kind: 'new', doc: item.doc }}>
                      <item.icon />
                      {t(item.label)}
                    </LinkComponent>
                  </DropdownMenuItem>
                </div>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      <div className="space-y-6">
        {/* The firm's money leads; client trust money sits beside it, never inside it. */}
        <div className="grid gap-6 lg:grid-cols-3">
          <HeroCashCard today={today} LinkComponent={LinkComponent} className="lg:col-span-2" />
          <TrustCard today={today} LinkComponent={LinkComponent} />
        </div>
        <KpiTiles today={today} LinkComponent={LinkComponent} />
        <div className="grid gap-6 xl:grid-cols-3">
          <RevenueExpenseChart today={today} className="xl:col-span-2" />
          <RevenueMixCard today={today} LinkComponent={LinkComponent} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <AgingCard today={today} LinkComponent={LinkComponent} />
          <OverdueInvoicesCard today={today} LinkComponent={LinkComponent} />
          <RecentActivityCard
            today={today}
            LinkComponent={LinkComponent}
            className="lg:col-span-2 xl:col-span-1"
          />
        </div>
      </div>
    </>
  )
}
