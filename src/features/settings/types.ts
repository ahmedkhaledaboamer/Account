export type { FirmSettings } from '@/types'
import type { DocKind } from '@/lib/numbering'
import { L, type LocalizedText } from '@/lib/i18n'

export const MONTH_NAMES = [
  L('يناير', 'January'),
  L('فبراير', 'February'),
  L('مارس', 'March'),
  L('أبريل', 'April'),
  L('مايو', 'May'),
  L('يونيو', 'June'),
  L('يوليو', 'July'),
  L('أغسطس', 'August'),
  L('سبتمبر', 'September'),
  L('أكتوبر', 'October'),
  L('نوفمبر', 'November'),
  L('ديسمبر', 'December'),
] as const

export const MONTH_OPTIONS = MONTH_NAMES.map((label, i) => ({ value: String(i + 1), label }))

export const SETTINGS_TABS = ['firm', 'tax', 'numbering', 'users', 'data'] as const
export type SettingsTab = (typeof SETTINGS_TABS)[number]

/** Document kinds whose number prefix is configurable, in display order. */
export const NUMBERED_DOCS: { kind: DocKind; label: LocalizedText }[] = [
  { kind: 'quote', label: L('عروض الأسعار', 'Quotes') },
  { kind: 'invoice', label: L('الفواتير', 'Invoices') },
  { kind: 'receipt', label: L('سندات القبض', 'Receipt vouchers') },
  { kind: 'payment', label: L('سندات الصرف', 'Payment vouchers') },
  { kind: 'trust', label: L('حركات الأمانات', 'Trust transactions') },
  { kind: 'journal', label: L('القيود اليومية', 'General journal') },
  { kind: 'case', label: L('ملفات القضايا', 'Case files') },
]
