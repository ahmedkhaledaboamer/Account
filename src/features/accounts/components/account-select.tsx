import { useMemo } from 'react'
import { Combobox, FieldShell, useFieldContext, type BaseFieldProps } from '@/components/form'
import type { Option } from '@/types'
import { useAccountsIndex } from '../hooks/use-accounts'
import type { Account } from '../types'
import { displayName, t } from '@/lib/i18n'

export interface AccountSelectProps {
  value: string | null
  onValueChange: (value: string | null) => void
  onBlur?: () => void
  /** "postable" = active leaf accounts (journal lines); "all" = any (ledger, reports). */
  scope?: 'postable' | 'all' | 'groups'
  /** Extra filter (e.g. only accounts under a tag). */
  filter?: (account: Account) => boolean
  placeholder?: string
  id?: string
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-required'?: boolean
}

/** Searchable account picker (by code or Arabic name), indented by depth. */
export function AccountSelect({
  scope = 'postable',
  filter,
  placeholder = t('اختر الحساب', 'Choose an account'),
  ...props
}: AccountSelectProps) {
  const { rows, byId, isPending } = useAccountsIndex()
  const options = useMemo<Option[]>(
    () =>
      rows
        .filter(({ account }) => {
          if (scope === 'postable' && (account.isGroup || !account.isActive)) return false
          if (scope === 'groups' && !account.isGroup) return false
          return filter ? filter(account) : true
        })
        .map(({ account, depth }) => {
          const parent = account.parentId ? byId.get(account.parentId) : undefined
          return {
            value: account.id,
            label: t(
              `${' '.repeat(scope === 'postable' ? 0 : depth)}${account.code} — ${account.name}${account.isActive ? '' : ' (موقوف)'}`,
              `${' '.repeat(scope === 'postable' ? 0 : depth)}${account.code} — ${account.nameEn || account.name}${account.isActive ? '' : ' (inactive)'}`,
            ),
            ...(parent ? { description: displayName(parent) } : {}),
          }
        }),
    [rows, byId, scope, filter],
  )
  return (
    <Combobox
      {...props}
      options={options}
      loading={isPending}
      placeholder={placeholder}
      searchPlaceholder={t('ابحث بالكود أو الاسم…', 'Search code or name…')}
      emptyText={t('لا يوجد حساب مطابق', 'No matching account')}
    />
  )
}

/** TanStack Form field: value is the account id ('' when empty). */
export function AccountSelectField({
  scope,
  filter,
  placeholder,
  ...shell
}: BaseFieldProps & Pick<AccountSelectProps, 'scope' | 'filter' | 'placeholder'>) {
  const field = useFieldContext<string>()
  return (
    <FieldShell {...shell}>
      {(a11y) => (
        <AccountSelect
          {...a11y}
          scope={scope}
          filter={filter}
          placeholder={placeholder}
          value={field.state.value || null}
          onValueChange={(v) => field.handleChange(v ?? '')}
          onBlur={field.handleBlur}
        />
      )}
    </FieldShell>
  )
}
