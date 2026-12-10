import { useMemo } from 'react'
import { useAccounts } from '@/features/accounts'
import { useCases } from '@/features/cases'
import { useClients, useClientsIndex } from '@/features/clients'
import { INVOICE_STATUS_MAP, useInvoices } from '@/features/invoices'
import { ENTRY_SOURCE_LABELS, ENTRY_STATUS_MAP, useJournalEntries } from '@/features/journal'
import { VOUCHER_STATUS_MAP, usePayments } from '@/features/payments'
import { QUOTE_STATUS_MAP, useQuotes } from '@/features/quotes'
import { RECEIPT_STATUS_MAP, useReceipts } from '@/features/receipts'
import { displayName, t } from '@/lib/i18n'
import { useFormat } from '@/lib/use-format'
import type { SearchDoc } from '../types'

const compact = (values: readonly (string | null | undefined)[]) =>
  values.filter((v): v is string => !!v)

/**
 * Every record the palette can find, as search documents. Mounted only while the
 * palette is open; the lists are the same cached queries the list screens use.
 */
export function useSearchDocs(): { docs: SearchDoc[]; loading: boolean } {
  const f = useFormat()
  const clients = useClients()
  const { nameOf } = useClientsIndex()
  const cases = useCases()
  const invoices = useInvoices()
  const quotes = useQuotes()
  const receipts = useReceipts()
  const payments = usePayments()
  const accounts = useAccounts()
  const entries = useJournalEntries()

  const docs = useMemo(() => {
    const out: SearchDoc[] = []
    for (const c of clients.data ?? [])
      out.push({
        key: `client:${c.id}`,
        group: 'clients',
        title: displayName(c),
        subtitle: compact([c.code, c.phone]).join(' · '),
        keywords: compact([c.name, c.nameEn, c.email, c.idNumber, c.trn]),
        meta: c.isActive ? undefined : t('موقوف', 'Inactive'),
        target: { kind: 'client', id: c.id },
      })
    for (const c of cases.data ?? [])
      out.push({
        key: `case:${c.id}`,
        group: 'cases',
        title: c.title,
        subtitle: compact([c.fileNo, nameOf(c.clientId), c.court]).join(' · '),
        keywords: compact([c.courtCaseNo, c.opponent]),
        target: { kind: 'case', id: c.id },
      })
    for (const i of invoices.data ?? [])
      out.push({
        key: `invoice:${i.id}`,
        group: 'invoices',
        title: i.number ?? t('فاتورة مسودة', 'Draft invoice'),
        subtitle: compact([nameOf(i.clientId), i.subject]).join(' · '),
        meta: `${f.money(i.totals.total)} · ${t(INVOICE_STATUS_MAP[i.displayStatus].label)}`,
        target: { kind: 'invoice', id: i.id },
      })
    for (const q of quotes.data ?? [])
      out.push({
        key: `quote:${q.id}`,
        group: 'quotes',
        title: q.number,
        subtitle: compact([nameOf(q.clientId), q.title]).join(' · '),
        meta: `${f.money(q.totals.total)} · ${t(QUOTE_STATUS_MAP[q.displayStatus].label)}`,
        target: { kind: 'quote', id: q.id },
      })
    for (const r of receipts.data ?? [])
      out.push({
        key: `receipt:${r.id}`,
        group: 'receipts',
        title: r.number,
        subtitle: compact([nameOf(r.clientId), r.memo]).join(' · '),
        keywords: compact([r.reference]),
        meta: `${f.money(r.amount)} · ${t(RECEIPT_STATUS_MAP[r.status].label)}`,
        trust: r.purpose === 'trust',
        target: { kind: 'receipt', id: r.id },
      })
    for (const p of payments.data ?? [])
      out.push({
        key: `payment:${p.id}`,
        group: 'payments',
        title: p.number,
        subtitle: compact([p.payee, p.clientId && nameOf(p.clientId), p.memo]).join(' · '),
        keywords: compact([p.reference]),
        meta: `${f.money(p.amount)} · ${t(VOUCHER_STATUS_MAP[p.status].label)}`,
        target: { kind: 'payment', id: p.id },
      })
    for (const a of accounts.data ?? [])
      out.push({
        key: `account:${a.id}`,
        group: 'accounts',
        title: `${a.code} — ${displayName(a)}`,
        keywords: compact([a.name, a.nameEn]),
        meta: a.isActive ? undefined : t('موقوف', 'Inactive'),
        // Group accounts have no ledger of their own: open the chart instead.
        target: a.isGroup ? { kind: 'path', to: '/accounts' } : { kind: 'account', id: a.id },
      })
    for (const e of entries.data ?? [])
      out.push({
        key: `entry:${e.id}`,
        group: 'entries',
        title: e.number ?? t('قيد مسودة', 'Draft entry'),
        subtitle: compact([t(e.memo || ENTRY_SOURCE_LABELS[e.source.type]), f.date(e.date)]).join(
          ' · ',
        ),
        keywords: compact([e.source.number]),
        meta: t(ENTRY_STATUS_MAP[e.status].label),
        target: { kind: 'entry', id: e.id },
      })
    return out
  }, [
    f,
    nameOf,
    clients.data,
    cases.data,
    invoices.data,
    quotes.data,
    receipts.data,
    payments.data,
    accounts.data,
    entries.data,
  ])

  const loading = [clients, cases, invoices, quotes, receipts, payments, accounts, entries].some(
    (q) => q.isPending,
  )
  return { docs, loading }
}
