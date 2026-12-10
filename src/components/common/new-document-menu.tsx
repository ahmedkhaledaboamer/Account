import type { LucideIcon } from 'lucide-react'
import { ChevronDownIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { t, type Translatable } from '@/lib/i18n'

export interface NewDocumentItem {
  label: Translatable
  icon: LucideIcon
  onSelect: () => void
  /** Styles the item as a trust-money action. */
  trust?: boolean
  separatorBefore?: boolean
}

/** "مستند جديد ▾" — a compact menu of create actions for a client/case page. */
export function NewDocumentMenu({
  items,
  label = t('مستند جديد', 'New document'),
}: {
  items: NewDocumentItem[]
  label?: string
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <PlusIcon />
          {label}
          <ChevronDownIcon className="opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {items.map((item) => (
          <div key={t(item.label)}>
            {item.separatorBefore && <DropdownMenuSeparator />}
            <DropdownMenuItem onSelect={item.onSelect} className={cn(item.trust && 'text-trust')}>
              <item.icon className={cn(item.trust && 'text-trust')} />
              {t(item.label)}
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
