import { UserSearchIcon } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/common'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { ClientSelect, useClientsIndex } from '@/features/clients'
import { StatementView, type StatementKind } from '@/features/journal'
import { cn } from '@/lib/utils'
import type { Id } from '@/types'
import { L, type LocalizedText, t } from '@/lib/i18n'

export interface ClientStatementReportProps {
  clientId?: Id
  kind: StatementKind
  onChange: (next: { clientId?: Id; kind: StatementKind }) => void
  onOpenEntry: (entryId: Id) => void
}

const KINDS: { value: StatementKind; label: LocalizedText }[] = [
  { value: 'receivable', label: L('كشف حساب الأتعاب', 'Fees statement') },
  { value: 'trust', label: L('كشف حساب الأمانات', 'Trust statement') },
]

export function ClientStatementReport({
  clientId,
  kind,
  onChange,
  onOpenEntry,
}: ClientStatementReportProps) {
  const { nameOf } = useClientsIndex()
  return (
    <>
      <div className="no-print">
        <PageHeader
          title={t('كشف حساب عميل', 'Client statement')}
          description={t(
            'حركة الأتعاب المستحقة أو الأمانات لموكل خلال فترة، مع الرصيد الجاري.',
            "A client's fee or trust movements over a period, with a running balance.",
          )}
        />
        <Card className="mb-4">
          <CardContent className="flex flex-wrap items-end gap-4">
            <div className="w-full max-w-sm space-y-1.5">
              <Label htmlFor="stmt-client">{t('الموكل', 'Client')}</Label>
              <ClientSelect
                id="stmt-client"
                includeInactive
                value={clientId ?? null}
                onValueChange={(v) => onChange({ ...(v ? { clientId: v } : {}), kind })}
              />
            </div>
            <div
              role="radiogroup"
              aria-label={t('نوع الكشف', 'Statement type')}
              className="inline-flex rounded-md border p-0.5"
            >
              {KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  role="radio"
                  aria-checked={kind === k.value}
                  onClick={() => onChange({ ...(clientId ? { clientId } : {}), kind: k.value })}
                  className={cn(
                    'rounded px-3 py-1.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    kind === k.value
                      ? k.value === 'trust'
                        ? 'bg-trust/15 text-trust'
                        : 'bg-secondary'
                      : 'hover:bg-muted',
                  )}
                >
                  {t(k.label)}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
      {clientId ? (
        <StatementView
          key={`${clientId}-${kind}`}
          kind={kind}
          clientId={clientId}
          title={nameOf(clientId)}
          onOpenEntry={onOpenEntry}
        />
      ) : (
        <EmptyState
          icon={UserSearchIcon}
          title={t('اختر موكلًا', 'Choose a client')}
          description={t(
            'اختر الموكل لعرض كشف حسابه وطباعته أو تصديره.',
            'Choose a client to view, print or export their statement.',
          )}
        />
      )}
    </>
  )
}
