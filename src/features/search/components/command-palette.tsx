import { useState, type ReactNode } from 'react'
import { Command as CommandPrimitive } from 'cmdk'
import {
  ArrowDownToLineIcon,
  BriefcaseIcon,
  CornerDownLeftIcon,
  FileCheck2Icon,
  FileTextIcon,
  HandCoinsIcon,
  LayoutGridIcon,
  ListTreeIcon,
  Loader2Icon,
  NotebookPenIcon,
  PlusIcon,
  SearchIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { L, t, type LocalizedText } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useSearchDocs } from '../hooks/use-search-docs'
import { searchDocs, type ResultGroup } from '../model'
import type { SearchDoc, SearchGroup, SearchTarget } from '../types'

const GROUPS: Record<SearchGroup, { label: LocalizedText; icon: LucideIcon }> = {
  create: { label: L('إنشاء', 'Create'), icon: PlusIcon },
  pages: { label: L('الصفحات', 'Pages'), icon: LayoutGridIcon },
  clients: { label: L('الموكلون', 'Clients'), icon: UsersIcon },
  cases: { label: L('القضايا', 'Cases'), icon: BriefcaseIcon },
  invoices: { label: L('الفواتير', 'Invoices'), icon: FileCheck2Icon },
  quotes: { label: L('عروض الأسعار', 'Quotes'), icon: FileTextIcon },
  receipts: { label: L('سندات القبض', 'Receipt vouchers'), icon: ArrowDownToLineIcon },
  payments: { label: L('سندات الصرف', 'Payment vouchers'), icon: HandCoinsIcon },
  accounts: { label: L('الحسابات', 'Accounts'), icon: ListTreeIcon },
  entries: { label: L('القيود', 'Journal entries'), icon: NotebookPenIcon },
}

/** Records first (what people search for most), then navigation. */
const ORDER: SearchGroup[] = [
  'clients',
  'cases',
  'invoices',
  'quotes',
  'receipts',
  'payments',
  'entries',
  'accounts',
  'pages',
  'create',
]

export interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Pages and create actions (the app knows its routes). */
  commands: readonly SearchDoc[]
  onSelect: (target: SearchTarget) => void
}

/** Global search: records, pages and actions in one keyboard-first list (Ctrl+K). */
export function CommandPalette({ open, onOpenChange, commands, onSelect }: CommandPaletteProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[10vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-2xl"
      >
        <DialogTitle className="sr-only">{t('البحث في النظام', 'Search the app')}</DialogTitle>
        <DialogDescription className="sr-only">
          {t(
            'ابحث عن موكل أو قضية أو مستند أو صفحة، ثم اضغط Enter لفتحه.',
            'Find a client, case, document or page, then press Enter to open it.',
          )}
        </DialogDescription>
        {/* Mounted only while open, so the lists load on first use. */}
        <PaletteBody
          commands={commands}
          onSelect={(target) => {
            onOpenChange(false)
            onSelect(target)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function PaletteBody({
  commands,
  onSelect,
}: {
  commands: readonly SearchDoc[]
  onSelect: (target: SearchTarget) => void
}) {
  const [query, setQuery] = useState('')
  const { docs, loading } = useSearchDocs()
  const searching = query.trim() !== ''
  const groups: ResultGroup[] = searching
    ? searchDocs([...docs, ...commands], query, { order: ORDER, perGroup: 6 })
    : (['create', 'pages'] as const)
        .map((group) => ({ group, items: commands.filter((c) => c.group === group) }))
        .filter((g) => g.items.length > 0)

  return (
    <Command shouldFilter={false} loop className="rounded-none bg-popover">
      <div className="flex items-center gap-3 border-b px-4">
        <SearchIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <CommandPrimitive.Input
          value={query}
          onValueChange={setQuery}
          placeholder={t(
            'ابحث عن موكل، قضية، فاتورة، سند، حساب…',
            'Search clients, cases, invoices, vouchers, accounts…',
          )}
          className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        {loading && searching && (
          <Loader2Icon className="size-4 shrink-0 animate-spin text-muted-foreground" aria-hidden />
        )}
        <kbd className="hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground sm:inline">
          Esc
        </kbd>
      </div>
      <CommandList className="max-h-[min(60vh,480px)] p-2">
        <CommandEmpty className="py-12 text-center text-sm text-muted-foreground">
          {loading
            ? t('جارٍ التحميل…', 'Loading…')
            : t(`لا نتائج لـ «${query.trim()}»`, `No results for “${query.trim()}”`)}
        </CommandEmpty>
        {groups.map(({ group, items }) => (
          <CommandGroup
            key={group}
            heading={t(GROUPS[group].label)}
            className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3"
          >
            {items.map((doc) => (
              <ResultItem
                key={doc.key}
                doc={doc}
                icon={doc.icon ?? GROUPS[group].icon}
                onSelect={() => onSelect(doc.target)}
              />
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div className="hidden items-center gap-4 border-t bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:flex">
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          {t('للتنقل', 'to move')}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>
            <CornerDownLeftIcon className="size-3" aria-hidden />
          </Kbd>
          {t('للفتح', 'to open')}
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>Esc</Kbd>
          {t('للإغلاق', 'to close')}
        </span>
      </div>
    </Command>
  )
}

function ResultItem({
  doc,
  icon: Icon,
  onSelect,
}: {
  doc: SearchDoc
  icon: LucideIcon
  onSelect: () => void
}) {
  return (
    <CommandItem value={doc.key} onSelect={onSelect} className="group gap-3 rounded-lg px-3 py-2">
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground group-data-[selected=true]:border-primary/30 group-data-[selected=true]:text-primary',
          doc.trust && 'border-trust/30 text-trust',
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        {/* The line follows the page direction; <bdi> keeps mixed Arabic/Latin in order. */}
        <span className="block truncate font-medium">
          <bdi>{doc.title}</bdi>
        </span>
        {doc.subtitle && (
          <span className="block truncate text-xs text-muted-foreground">{doc.subtitle}</span>
        )}
      </span>
      {doc.meta && (
        <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
          <bdi>{doc.meta}</bdi>
        </span>
      )}
      <CornerDownLeftIcon
        className="size-3.5 shrink-0 text-muted-foreground opacity-0 group-data-[selected=true]:opacity-100 rtl:-scale-x-100"
        aria-hidden
      />
    </CommandItem>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border bg-background px-1 font-sans text-[10px] font-medium">
      {children}
    </kbd>
  )
}
