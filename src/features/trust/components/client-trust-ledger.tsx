import { useState } from 'react'
import { ArrowDownToLineIcon, ArrowUpFromLineIcon, HandCoinsIcon, UndoIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCasesIndex } from '@/features/cases'
import { StatementView } from '@/features/journal'
import type { Id } from '@/types'
import { TrustTransactionDialog, type TrustDialogState } from './trust-transaction-dialog'
import { t } from '@/lib/i18n'

interface ClientTrustLedgerProps {
  clientId: Id
  /** Restrict to one case (case profile). */
  caseId?: Id
  title: string
  onOpenEntry: (entryId: Id) => void
}

/** Per-client (or per-case) trust ledger with quick trust actions. */
export function ClientTrustLedger({
  clientId,
  caseId,
  title,
  onOpenEntry,
}: ClientTrustLedgerProps) {
  const [dialog, setDialog] = useState<TrustDialogState>(null)
  const { labelOf } = useCasesIndex()
  const open = (kind: NonNullable<TrustDialogState>['kind']) =>
    setDialog({ kind, clientId, ...(caseId ? { caseId } : {}) })
  return (
    <>
      <StatementView
        kind="trust"
        clientId={caseId ? undefined : clientId}
        caseId={caseId}
        title={title}
        onOpenEntry={onOpenEntry}
        caseLabel={labelOf}
        actions={
          <>
            <Button size="sm" onClick={() => open('deposit')}>
              <ArrowDownToLineIcon />
              {t('إيداع', 'Deposit')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => open('disbursement')}>
              <ArrowUpFromLineIcon />
              {t('صرف', 'Paid out')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => open('refund')}>
              <UndoIcon />
              {t('رد', 'Refund')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => open('apply_to_fees')}>
              <HandCoinsIcon />
              {t('سداد أتعاب', 'Fee payment')}
            </Button>
          </>
        }
      />
      <TrustTransactionDialog state={dialog} onClose={() => setDialog(null)} />
    </>
  )
}
