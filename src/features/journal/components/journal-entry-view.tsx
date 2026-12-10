import { useState } from 'react'
import { toast } from 'sonner'
import {
  CheckCircle2Icon,
  FileTextIcon,
  PencilIcon,
  PrinterIcon,
  Trash2Icon,
  Undo2Icon,
} from 'lucide-react'
import { DateText, ErrorState, Money, PageHeader } from '@/components/common'
import { createDataTableColumnHelper, DataTable } from '@/components/data-table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { entryTotals, validateEntry, type JournalLine } from '@/domain/accounting'
import { useAccountsIndex } from '@/features/accounts'
import { useCasesIndex } from '@/features/cases'
import { useClientsIndex } from '@/features/clients'
import { getErrorIssues } from '@/lib/errors'
import { sumBy } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import type { Id } from '@/types'
import { useDeleteDraft, useJournalEntry, usePostEntry } from '../hooks/use-journal'
import { ENTRY_SOURCE_LABELS } from '../types'
import { EntryStatusBadge } from './entry-status-badge'
import { ReverseEntryDialog } from './reverse-entry-dialog'
import { displayName, t } from '@/lib/i18n'

interface JournalEntryViewProps {
  entryId: Id
  onEdit: (id: Id) => void
  onOpenEntry: (id: Id) => void
  onOpenLedger: (accountId: Id) => void
  onDeleted: () => void
  /** Opens the invoice / receipt / payment voucher that generated the entry. */
  onOpenDocument?: (type: DocumentSourceType, id: Id) => void
}

export type DocumentSourceType = 'invoice' | 'receipt' | 'payment'
const DOCUMENT_SOURCES = new Set<string>(['invoice', 'receipt', 'payment'])
const isDocumentSource = (type: string): type is DocumentSourceType => DOCUMENT_SOURCES.has(type)

const col = createDataTableColumnHelper<JournalLine>()

export function JournalEntryView({
  entryId,
  onEdit,
  onOpenEntry,
  onOpenLedger,
  onDeleted,
  onOpenDocument,
}: JournalEntryViewProps) {
  const f = useFormat()
  const query = useJournalEntry(entryId)
  const { byId } = useAccountsIndex()
  const { nameOf } = useClientsIndex()
  const { byId: casesById } = useCasesIndex()
  const post = usePostEntry()
  const remove = useDeleteDraft()
  const [reverseOpen, setReverseOpen] = useState(false)

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />

  const entry = query.data
  const totals = entryTotals(entry.lines)
  const issues = entry.status === 'draft' ? validateEntry(entry, byId) : []
  const sourceType = entry.source.type
  const fromDocument = isDocumentSource(sourceType)
  // Document entries are corrected by cancelling the document itself.
  const canReverse =
    entry.status === 'posted' && !entry.reversedById && sourceType !== 'reversal' && !fromDocument

  const columns = col.columns([
    col.accessor('accountId', {
      header: t('الحساب', 'Account'),
      enableSorting: false,
      cell: (info) => {
        const account = byId.get(info.getValue())
        return account ? (
          <button
            type="button"
            className="text-start hover:underline"
            onClick={() => onOpenLedger(account.id)}
            title={t('فتح دفتر الأستاذ', 'Open ledger')}
          >
            <span className="num me-2 font-mono text-xs text-muted-foreground">{account.code}</span>
            {displayName(account)}
          </button>
        ) : (
          <span className="text-muted-foreground">{t('حساب غير معروف', 'Unknown account')}</span>
        )
      },
    }),
    col.accessor((l) => l.memo ?? '', {
      id: 'memo',
      header: t('بيان السطر', 'Line description'),
      enableSorting: false,
    }),
    col.display({
      id: 'dimension',
      header: t('الموكل / القضية', 'Client / case'),
      cell: ({ row }) => {
        const l = row.original
        if (!l.clientId && !l.caseId && !l.partnerId) return '—'
        const kase = l.caseId ? casesById.get(l.caseId) : undefined
        return (
          <div className="space-y-0.5">
            {l.clientId && <Badge variant="outline">{nameOf(l.clientId)}</Badge>}
            {l.partnerId && <Badge variant="outline">{t('شريك', 'Partner')}</Badge>}
            {kase && (
              <p className="num text-xs text-muted-foreground">
                {kase.fileNo} — {kase.title}
              </p>
            )}
          </div>
        )
      },
    }),
    col.accessor('debit', {
      header: t('مدين', 'Debit'),
      enableSorting: false,
      meta: { type: 'money' },
      cell: (info) => (info.getValue() ? <Money value={info.getValue()} /> : ''),
      footer: () => <Money value={sumBy(entry.lines, (l) => l.debit)} />,
    }),
    col.accessor('credit', {
      header: t('دائن', 'Credit'),
      enableSorting: false,
      meta: { type: 'money' },
      cell: (info) => (info.getValue() ? <Money value={info.getValue()} /> : ''),
      footer: () => <Money value={sumBy(entry.lines, (l) => l.credit)} />,
    }),
  ])

  return (
    <>
      <PageHeader
        documentTitle={
          entry.number
            ? t(`قيد ${entry.number}`, `Entry ${entry.number}`)
            : t('قيد (مسودة)', 'Entry (draft)')
        }
        title={
          <span className="flex flex-wrap items-center gap-3">
            {entry.number ? (
              <span className="num">{entry.number}</span>
            ) : (
              t('قيد (مسودة)', 'Entry (draft)')
            )}
            <EntryStatusBadge entry={entry} />
          </span>
        }
        description={entry.memo}
        actions={
          <>
            {entry.status === 'draft' && (
              <>
                <Button
                  disabled={!totals.isBalanced || issues.length > 0 || post.isPending}
                  onClick={() =>
                    post.mutate(entry.id, {
                      onError: (e) =>
                        toast.error(t('تعذّر ترحيل القيد', "Couldn't post the entry"), {
                          description: getErrorIssues(e).join(' — '),
                        }),
                    })
                  }
                >
                  <CheckCircle2Icon />
                  {t('ترحيل', 'Post')}
                </Button>
                <Button variant="outline" onClick={() => onEdit(entry.id)}>
                  <PencilIcon />
                  {t('تعديل', 'Edit')}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" className="text-destructive">
                      <Trash2Icon />
                      {t('حذف', 'Delete')}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t('حذف المسودة؟', 'Delete the draft?')}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t('لا يمكن التراجع عن هذا الإجراء.', "This can't be undone.")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t('إلغاء', 'Cancel')}</AlertDialogCancel>
                      <AlertDialogAction
                        destructive
                        onClick={() => remove.mutate(entry.id, { onSuccess: onDeleted })}
                      >
                        {t('حذف', 'Delete')}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
            {fromDocument && entry.source.id && onOpenDocument && (
              <Button
                variant="outline"
                onClick={() => onOpenDocument(sourceType, entry.source.id ?? '')}
              >
                <FileTextIcon />
                {t('فتح المستند', 'Open document')}
              </Button>
            )}
            {canReverse && (
              <Button variant="outline" onClick={() => setReverseOpen(true)}>
                <Undo2Icon />
                {t('عكس القيد', 'Reverse entry')}
              </Button>
            )}
            <Button variant="outline" onClick={() => window.print()}>
              <PrinterIcon />
              {t('طباعة', 'Print')}
            </Button>
          </>
        }
      />

      <Card className="mb-4">
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Info label={t('التاريخ', 'Date')}>
            <DateText value={entry.date} style="long" />
          </Info>
          <Info label={t('المصدر', 'Source')}>
            {t(ENTRY_SOURCE_LABELS[entry.source.type])}
            {entry.source.number && <span className="num ms-1">({entry.source.number})</span>}
            {fromDocument && entry.status === 'posted' && !entry.reversedById && (
              <p className="text-xs text-muted-foreground">
                {t(
                  'لتصحيحه ألغِ المستند نفسه (يُنشئ قيدًا عكسيًا).',
                  'To correct it, cancel the document itself (this creates a reversal entry).',
                )}
              </p>
            )}
          </Info>
          <Info label={t('المرجع', 'Reference')}>{entry.reference ?? '—'}</Info>
          <Info label={t('الإجمالي', 'Total')}>
            <Money value={totals.debit} />
          </Info>
          {entry.postedAt && (
            <Info label={t('تاريخ الترحيل', 'Posted on')}>{f.dateTime(entry.postedAt)}</Info>
          )}
          {entry.reversalOfId && (
            <Info label={t('يعكس القيد', 'Reverses entry')}>
              <Button
                variant="link"
                className="h-auto p-0"
                onClick={() => onOpenEntry(entry.reversalOfId ?? '')}
              >
                {entry.source.number ?? t('القيد الأصلي', 'Original entry')}
              </Button>
            </Info>
          )}
          {entry.reversedById && (
            <Info label={t('تم عكسه بالقيد', 'Reversed by entry')}>
              <Button
                variant="link"
                className="h-auto p-0"
                onClick={() => onOpenEntry(entry.reversedById ?? '')}
              >
                {t('عرض القيد العكسي', 'View reversal entry')}
              </Button>
            </Info>
          )}
        </CardContent>
      </Card>

      {issues.length > 0 && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm"
        >
          <p className="mb-1 font-medium">
            {t('هذه المسودة لا يمكن ترحيلها بعد:', "This draft can't be posted yet:")}
          </p>
          <ul className="list-disc space-y-0.5 ps-5">
            {issues.map((i) => (
              <li key={`${i.code}-${i.lineIndex ?? ''}`}>{t(i.message)}</li>
            ))}
          </ul>
        </div>
      )}

      <DataTable
        caption={t('سطور القيد', 'Entry lines')}
        columns={columns}
        data={entry.lines}
        getRowId={(l) => l.id}
        hideToolbar
        hidePagination
      />

      <ReverseEntryDialog
        entry={entry}
        open={reverseOpen}
        onOpenChange={setReverseOpen}
        onReversed={(r) => onOpenEntry(r.id)}
      />
    </>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="font-medium">{children}</div>
    </div>
  )
}
