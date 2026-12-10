import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { JournalEntryView } from '@/features/journal'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/journal/$entryId/')({
  component: EntryPage,
})

function EntryPage() {
  const { entryId } = Route.useParams()
  const navigate = useNavigate()
  return (
    <>
      <Link
        to="/journal"
        className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowRightIcon className="size-4 ltr:rotate-180" />
        {t('القيود اليومية', 'General journal')}
      </Link>
      <JournalEntryView
        entryId={entryId}
        onEdit={(id) => void navigate({ to: '/journal/$entryId/edit', params: { entryId: id } })}
        onOpenEntry={(id) => void navigate({ to: '/journal/$entryId', params: { entryId: id } })}
        onOpenLedger={(accountId) => void navigate({ to: '/ledger', search: { accountId } })}
        onDeleted={() => void navigate({ to: '/journal' })}
        onOpenDocument={(type, id) => {
          if (type === 'invoice')
            void navigate({ to: '/invoices/$invoiceId', params: { invoiceId: id } })
          else if (type === 'receipt')
            void navigate({ to: '/receipts/$receiptId', params: { receiptId: id } })
          else void navigate({ to: '/payments/$paymentId', params: { paymentId: id } })
        }}
      />
    </>
  )
}
