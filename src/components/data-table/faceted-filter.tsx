import type { Column, RowData } from '@tanstack/react-table'
import { CheckIcon, ListFilterIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { commandFilter } from '@/lib/format'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { Option } from '@/types'
import type { DataTableFeatures } from './features'
import { t, type Translatable } from '@/lib/i18n'

interface DataTableFacetedFilterProps<TData extends RowData> {
  column: Column<DataTableFeatures, TData, unknown>
  title: Translatable
  options: Option[]
}

export function DataTableFacetedFilter<TData extends RowData>({
  column,
  title,
  options,
}: DataTableFacetedFilterProps<TData>) {
  const f = useFormat()
  const facets = column.getFacetedUniqueValues()
  const selected = new Set((column.getFilterValue() as string[] | undefined) ?? [])

  const toggle = (value: string) => {
    const next = new Set(selected)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    column.setFilterValue(next.size ? Array.from(next) : undefined)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 border-dashed">
          <ListFilterIcon />
          {t(title)}
          {selected.size > 0 && (
            <>
              <Separator orientation="vertical" className="mx-1 h-4" />
              <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                {f.integer(selected.size)}
              </Badge>
              <div className="hidden gap-1 lg:flex">
                {selected.size > 2 ? (
                  <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                    {f.integer(selected.size)} {t('محدد', 'selected')}
                  </Badge>
                ) : (
                  options
                    .filter((o) => selected.has(o.value))
                    .map((o) => (
                      <Badge
                        key={o.value}
                        variant="secondary"
                        className="rounded-sm px-1 font-normal"
                      >
                        {t(o.label)}
                      </Badge>
                    ))
                )}
              </div>
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-0" align="start">
        <Command filter={commandFilter}>
          <CommandInput placeholder={t(title)} />
          <CommandList>
            <CommandEmpty>{t('لا توجد نتائج', 'No results')}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selected.has(option.value)
                const count = facets.get(option.value)
                return (
                  <CommandItem
                    key={option.value}
                    value={option.value}
                    keywords={[t(option.label)]}
                    onSelect={() => toggle(option.value)}
                    aria-checked={isSelected}
                    role="menuitemcheckbox"
                  >
                    <div
                      className={cn(
                        'flex size-4 items-center justify-center rounded-[4px] border',
                        isSelected
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-input',
                      )}
                    >
                      {isSelected && <CheckIcon className="size-3.5 text-current" />}
                    </div>
                    <span>{t(option.label)}</span>
                    {count !== undefined && (
                      <span className="ms-auto flex size-4 items-center justify-center text-xs text-muted-foreground">
                        {f.integer(count)}
                      </span>
                    )}
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {selected.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    onSelect={() => column.setFilterValue(undefined)}
                    className="justify-center"
                  >
                    {t('مسح الفلتر', 'Clear filter')}
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
