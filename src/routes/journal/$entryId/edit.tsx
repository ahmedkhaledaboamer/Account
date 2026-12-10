import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { ErrorState, PageHeader } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { JournalEntryForm, useJournalEntry } from '@/features/journal'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/journal/$entryId/edit')({
  component: EditEntryPage,
})

function EditEntryPage() {
  const { entryId } = Route.useParams()
  const navigate = useNavigate()
  const query = useJournalEntry(entryId)

  if (query.isPending) return <Skeleton className="h-96 w-full" />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  // Posted entries are immutable: send the user back to the read-only view.
  if (query.data.status !== 'draft')
    return <Navigate to="/journal/$entryId" params={{ entryId }} replace />

  const toView = () => void navigate({ to: '/journal/$entryId', params: { entryId } })
  return (
    <>
      <PageHeader title={t('تعديل مسودة القيد', 'Edit draft entry')} />
      <JournalEntryForm entry={query.data} onSaved={toView} onCancel={toView} />
    </>
  )
}
