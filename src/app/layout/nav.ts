import type { LinkProps } from '@tanstack/react-router'
import {
  BookOpenTextIcon,
  BriefcaseIcon,
  FileCheck2Icon,
  FileTextIcon,
  HandCoinsIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  ListTreeIcon,
  NotebookPenIcon,
  PieChartIcon,
  ReceiptIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { L, type LocalizedText } from '@/lib/i18n'

export interface NavItem {
  label: LocalizedText
  to: NonNullable<LinkProps['to']>
  icon: LucideIcon
  /** Highlights trust-money screens with the dedicated trust color. */
  tone?: 'trust'
}

export interface NavGroup {
  label: LocalizedText
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: L('عام', 'General'),
    items: [{ label: L('لوحة التحكم', 'Dashboard'), to: '/', icon: LayoutDashboardIcon }],
  },
  {
    label: L('الموكلون والقضايا', 'Clients & cases'),
    items: [
      { label: L('الموكلون', 'Clients'), to: '/clients', icon: UsersIcon },
      { label: L('القضايا', 'Cases'), to: '/cases', icon: BriefcaseIcon },
      {
        label: L('أمانات الموكلين', 'Client trust'),
        to: '/trust',
        icon: ShieldCheckIcon,
        tone: 'trust',
      },
    ],
  },
  {
    label: L('المستندات', 'Documents'),
    items: [
      { label: L('عروض الأسعار', 'Quotes'), to: '/quotes', icon: FileTextIcon },
      { label: L('الفواتير', 'Invoices'), to: '/invoices', icon: FileCheck2Icon },
      { label: L('سندات القبض', 'Receipt vouchers'), to: '/receipts', icon: ReceiptIcon },
      { label: L('سندات الصرف', 'Payment vouchers'), to: '/payments', icon: HandCoinsIcon },
    ],
  },
  {
    label: L('المحاسبة', 'Accounting'),
    items: [
      { label: L('دليل الحسابات', 'Chart of accounts'), to: '/accounts', icon: ListTreeIcon },
      { label: L('القيود اليومية', 'General journal'), to: '/journal', icon: NotebookPenIcon },
      { label: L('دفتر الأستاذ', 'Ledger'), to: '/ledger', icon: BookOpenTextIcon },
      {
        label: L('جاري الشركاء', 'Partner accounts'),
        to: '/partners',
        icon: LandmarkIcon,
      },
    ],
  },
  {
    label: L('التحليل', 'Analysis'),
    items: [
      { label: L('التقارير', 'Reports'), to: '/reports', icon: PieChartIcon },
      { label: L('الإعدادات', 'Settings'), to: '/settings', icon: SettingsIcon },
    ],
  },
]

/** Create actions shared by the top bar's "+" menu and the search palette. */
export const CREATE_ITEMS: {
  label: LocalizedText
  to: NonNullable<LinkProps['to']>
  icon: LucideIcon
}[] = [
  { label: L('فاتورة جديدة', 'New invoice'), to: '/invoices/new', icon: FileCheck2Icon },
  { label: L('سند قبض جديد', 'New receipt voucher'), to: '/receipts/new', icon: ReceiptIcon },
  { label: L('سند صرف جديد', 'New payment voucher'), to: '/payments/new', icon: HandCoinsIcon },
  { label: L('عرض سعر جديد', 'New quote'), to: '/quotes/new', icon: FileTextIcon },
  { label: L('قيد يومية جديد', 'New journal entry'), to: '/journal/new', icon: NotebookPenIcon },
]

/** Pages outside the sidebar that still get a breadcrumb. */
const EXTRA_SECTIONS: { group: LocalizedText; item: NavItem }[] = [
  {
    group: L('الحساب', 'Account'),
    item: { label: L('ملفي الشخصي', 'My profile'), to: '/profile', icon: UsersIcon },
  },
]

export interface NavLocation {
  group: LocalizedText
  item: NavItem
  /** True on a page below the item (a record, a form, a report). */
  nested: boolean
}

/** The sidebar section a path belongs to (longest matching prefix), for breadcrumbs. */
export function navLocation(pathname: string): NavLocation | null {
  const path = pathname.replace(/\/+$/, '') || '/'
  let best: NavLocation | null = null
  const sections = [
    ...NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ group: g.label, item }))),
    ...EXTRA_SECTIONS,
  ]
  for (const { group, item } of sections) {
    const to = String(item.to)
    const matches = to === '/' ? path === '/' : path === to || path.startsWith(`${to}/`)
    if (matches && (!best || to.length > String(best.item.to).length))
      best = { group, item, nested: path !== to }
  }
  return best
}
