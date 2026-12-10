import * as React from 'react'
import { CheckIcon, ChevronsUpDownIcon, Loader2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { commandFilter } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Option } from '@/types'
import { t } from '@/lib/i18n'

export interface ComboboxProps {
  id?: string
  options: Option[]
  value: string | null
  onValueChange: (value: string | null) => void
  onBlur?: () => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  loading?: boolean
  disabled?: boolean
  /** Allow clearing by re-selecting the current option. Default true. */
  deselectable?: boolean
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-required'?: boolean
}

/**
 * Searchable select (Arabic-aware matching). Base for ClientSelect / CaseSelect /
 * AccountSelect, which wrap it with data from their feature's query hooks.
 */
export const Combobox = React.forwardRef<HTMLButtonElement, ComboboxProps>(
  (
    {
      id,
      options,
      value,
      onValueChange,
      onBlur,
      placeholder = t('اختر…', 'Select…'),
      searchPlaceholder = t('ابحث…', 'Search…'),
      emptyText = t('لا توجد نتائج', 'No results'),
      loading = false,
      disabled,
      deselectable = true,
      className,
      ...aria
    },
    ref,
  ) => {
    const [open, setOpen] = React.useState(false)
    const selected = options.find((o) => o.value === value)

    return (
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) onBlur?.()
        }}
      >
        <PopoverTrigger asChild>
          <Button
            ref={ref}
            id={id}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              'w-full justify-between border-input bg-transparent px-3 font-normal aria-invalid:border-destructive dark:bg-input/30',
              !selected && 'text-muted-foreground',
              className,
            )}
            {...aria}
          >
            <span className="truncate">{selected ? t(selected.label) : placeholder}</span>
            {loading ? (
              <Loader2Icon className="animate-spin opacity-50" />
            ) : (
              <ChevronsUpDownIcon className="opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-56 p-0" align="start">
          <Command filter={commandFilter}>
            <CommandInput placeholder={searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{loading ? t('جارٍ التحميل…', 'Loading…') : emptyText}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    keywords={[t(option.label), option.description ?? '']}
                    disabled={option.disabled}
                    onSelect={() => {
                      const next = option.value === value && deselectable ? null : option.value
                      onValueChange(next)
                      setOpen(false)
                      onBlur?.()
                    }}
                  >
                    <CheckIcon
                      className={cn('size-4', option.value === value ? 'opacity-100' : 'opacity-0')}
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate">{t(option.label)}</span>
                      {option.description && (
                        <span className="truncate text-xs text-muted-foreground">
                          {option.description}
                        </span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    )
  },
)
Combobox.displayName = 'Combobox'
