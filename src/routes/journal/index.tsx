import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { tableSearchSchema } from '@/components/data-table'
import { JournalList } from '@/features/journal'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/journal/')({
  validateSearch: tableSearchSchema,
  component: JournalPage,
})

function JournalPage() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <>
      <PageHeader
        title={t('القيود اليومية', 'General journal')}
        description={t(
          'دفتر اليومية العامة — القيود المرحّلة لا تُعدّل، والتصحيح بقيد عكسي.',
          "The general journal — posted entries can't be edited; corrections are made with a reversal entry.",
        )}
      />
      <JournalList
        search={search}
        onSearchChange={(next) => void navigate({ search: next, replace: true })}
        onOpenEntry={(entryId) => void navigate({ to: '/journal/$entryId', params: { entryId } })}
        onNew={() => void navigate({ to: '/journal/new' })}
      />
    </>
  )
}
