import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { JournalEntryForm } from '@/features/journal'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/journal/new')({
  component: NewEntryPage,
})

function NewEntryPage() {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader
        title={t('قيد يومية جديد', 'New journal entry')}
        description={t(
          'أدخل سطور القيد؛ لا يمكن الترحيل إلا إذا تساوى المدين مع الدائن.',
          'Enter the entry lines; it can only be posted when debits equal credits.',
        )}
      />
      <JournalEntryForm
        onSaved={(entry) =>
          void navigate({ to: '/journal/$entryId', params: { entryId: entry.id } })
        }
        onCancel={() => void navigate({ to: '/journal' })}
      />
    </>
  )
}
