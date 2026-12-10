import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { CircleUserIcon, SearchIcon } from 'lucide-react'
import { CommandPalette, type SearchDoc, type SearchTarget } from '@/features/search'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { CREATE_ITEMS, NAV_GROUPS } from './nav'

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

/** Typing somewhere already: "/" belongs to the field, not to the shortcut. */
function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/** The top bar's search field and the palette it opens (Ctrl/⌘+K or "/"). */
export function GlobalSearch({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const commands: SearchDoc[] = [
    ...CREATE_ITEMS.map((c) => ({
      key: `create:${c.to}`,
      group: 'create' as const,
      title: t(c.label),
      icon: c.icon,
      target: { kind: 'path' as const, to: String(c.to) },
    })),
    ...NAV_GROUPS.flatMap((g) =>
      g.items.map((item) => ({
        key: `page:${item.to}`,
        group: 'pages' as const,
        title: t(item.label),
        subtitle: t(g.label),
        icon: item.icon,
        trust: item.tone === 'trust',
        target: { kind: 'path' as const, to: String(item.to) },
      })),
    ),
    {
      key: 'page:/profile',
      group: 'pages',
      title: t('ملفي الشخصي', 'My profile'),
      subtitle: t('الحساب', 'Account'),
      icon: CircleUserIcon,
      target: { kind: 'path', to: '/profile' },
    },
  ]

  const go = (target: SearchTarget) => {
    switch (target.kind) {
      case 'path':
        return void navigate({ href: target.to })
      case 'client':
        return void navigate({ to: '/clients/$clientId', params: { clientId: target.id } })
      case 'case':
        return void navigate({ to: '/cases/$caseId', params: { caseId: target.id } })
      case 'invoice':
        return void navigate({ to: '/invoices/$invoiceId', params: { invoiceId: target.id } })
      case 'quote':
        return void navigate({ to: '/quotes/$quoteId', params: { quoteId: target.id } })
      case 'receipt':
        return void navigate({ to: '/receipts/$receiptId', params: { receiptId: target.id } })
      case 'payment':
        return void navigate({ to: '/payments/$paymentId', params: { paymentId: target.id } })
      case 'entry':
        return void navigate({ to: '/journal/$entryId', params: { entryId: target.id } })
      case 'account':
        return void navigate({ to: '/ledger', search: { accountId: target.id } })
    }
  }

  const shortcut = IS_MAC ? '⌘K' : 'Ctrl K'
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('بحث', 'Search')}
        aria-keyshortcuts={IS_MAC ? 'Meta+K /' : 'Control+K /'}
        className={cn(
          'flex h-9 items-center gap-2 rounded-lg border bg-muted/50 px-2.5 text-sm text-muted-foreground shadow-xs transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring dark:bg-input/30',
          className,
        )}
      >
        <SearchIcon className="size-4 shrink-0" aria-hidden />
        <span className="hidden flex-1 truncate text-start sm:block">
          {t('ابحث عن موكل، فاتورة، قضية…', 'Search clients, invoices…')}
        </span>
        <kbd
          dir="ltr"
          className="hidden shrink-0 rounded border bg-background px-1.5 py-0.5 font-sans text-[10px] font-medium lg:inline-block"
        >
          {shortcut}
        </kbd>
      </button>
      <CommandPalette open={open} onOpenChange={setOpen} commands={commands} onSelect={go} />
    </>
  )
}
