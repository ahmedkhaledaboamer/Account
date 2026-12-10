import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  FileSignatureIcon,
  FileTextIcon,
  GavelIcon,
  HandCoinsIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  Undo2Icon,
} from 'lucide-react'
import { z } from 'zod'
import { NewDocumentMenu } from '@/components/common'
import { CasesList, useCasesIndex } from '@/features/cases'
import { CLIENT_PROFILE_TABS, ClientProfile, useClient } from '@/features/clients'
import { InvoicesList } from '@/features/invoices'
import {
  LinkedEntries,
  StatementView,
  useCaseFinancials,
  useClientSummaries,
} from '@/features/journal'
import { PaymentsList } from '@/features/payments'
import { QuotesList } from '@/features/quotes'
import { ReceiptsList } from '@/features/receipts'
import { ClientTrustLedger } from '@/features/trust'
import { displayName, t } from '@/lib/i18n'

const searchSchema = z.object({
  tab: z.enum(CLIENT_PROFILE_TABS).optional().catch(undefined),
})

export const Route = createFileRoute('/clients/$clientId')({
  validateSearch: searchSchema,
  component: ClientPage,
})

function ClientPage() {
  const { clientId } = Route.useParams()
  const { tab = 'cases' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const client = useClient(clientId)
  const summaries = useClientSummaries()
  const { financials, isPending: financialsLoading } = useCaseFinancials()
  const { labelOf } = useCasesIndex()
  const openEntry = (entryId: string) =>
    void navigate({ to: '/journal/$entryId', params: { entryId } })
  const title = client.data ? displayName(client.data) : ''

  return (
    <>
      <Link
        to="/clients"
        className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowRightIcon className="size-4 ltr:rotate-180" />
        {t('الموكلون', 'Clients')}
      </Link>
      <ClientProfile
        clientId={clientId}
        summary={summaries.summaries?.get(clientId)}
        summaryLoading={summaries.isPending}
        actions={
          <NewDocumentMenu
            items={[
              {
                label: t('عرض سعر', 'Quote'),
                icon: FileSignatureIcon,
                onSelect: () => void navigate({ to: '/quotes/new', search: { clientId } }),
              },
              {
                label: t('فاتورة', 'Invoice'),
                icon: FileTextIcon,
                onSelect: () => void navigate({ to: '/invoices/new', search: { clientId } }),
              },
              {
                label: t('سند قبض — سداد أتعاب', 'Receipt voucher — fee payment'),
                icon: ReceiptIcon,
                onSelect: () =>
                  void navigate({ to: '/receipts/new', search: { clientId, purpose: 'fees' } }),
                separatorBefore: true,
              },
              {
                label: t('سند قبض — إيداع أمانة', 'Receipt voucher — trust deposit'),
                icon: ShieldCheckIcon,
                trust: true,
                onSelect: () =>
                  void navigate({ to: '/receipts/new', search: { clientId, purpose: 'trust' } }),
              },
              {
                label: t('رسوم محكمة على حساب الموكل', 'Court fees charged to the client'),
                icon: GavelIcon,
                onSelect: () =>
                  void navigate({
                    to: '/payments/new',
                    search: { clientId, kind: 'court_fee_receivable' },
                  }),
                separatorBefore: true,
              },
              {
                label: t('رسوم محكمة من الأمانة', 'Court fees from trust'),
                icon: HandCoinsIcon,
                trust: true,
                onSelect: () =>
                  void navigate({
                    to: '/payments/new',
                    search: { clientId, kind: 'court_fee_trust' },
                  }),
              },
              {
                label: t('رد أمانة', 'Trust refund'),
                icon: Undo2Icon,
                trust: true,
                onSelect: () =>
                  void navigate({
                    to: '/payments/new',
                    search: { clientId, kind: 'trust_refund' },
                  }),
              },
            ]}
          />
        }
        tab={tab}
        onTabChange={(next) => void navigate({ search: { tab: next }, replace: true })}
        tabs={{
          cases: (
            <CasesList
              clientId={clientId}
              financials={financials}
              financialsLoading={financialsLoading}
              onOpenCase={(caseId) => void navigate({ to: '/cases/$caseId', params: { caseId } })}
            />
          ),
          statement: (
            <StatementView
              kind="receivable"
              clientId={clientId}
              title={title}
              onOpenEntry={openEntry}
              caseLabel={labelOf}
            />
          ),
          trust: <ClientTrustLedger clientId={clientId} title={title} onOpenEntry={openEntry} />,
          documents: (
            <div className="space-y-8">
              <DocSection title={t('الفواتير', 'Invoices')}>
                <InvoicesList
                  clientId={clientId}
                  onOpen={(invoiceId) =>
                    void navigate({ to: '/invoices/$invoiceId', params: { invoiceId } })
                  }
                />
              </DocSection>
              <DocSection title={t('سندات القبض', 'Receipt vouchers')}>
                <ReceiptsList
                  clientId={clientId}
                  onOpen={(receiptId) =>
                    void navigate({ to: '/receipts/$receiptId', params: { receiptId } })
                  }
                />
              </DocSection>
              <DocSection title={t('سندات الصرف', 'Payment vouchers')}>
                <PaymentsList
                  clientId={clientId}
                  onOpen={(paymentId) =>
                    void navigate({ to: '/payments/$paymentId', params: { paymentId } })
                  }
                />
              </DocSection>
              <DocSection title={t('عروض الأسعار', 'Quotes')}>
                <QuotesList
                  clientId={clientId}
                  onOpen={(quoteId) =>
                    void navigate({ to: '/quotes/$quoteId', params: { quoteId } })
                  }
                />
              </DocSection>
              <DocSection title={t('كل القيود', 'All entries')}>
                <LinkedEntries
                  clientId={clientId}
                  caption={t(`قيود ${title}`, `Entries — ${title}`)}
                  onOpenEntry={openEntry}
                />
              </DocSection>
            </div>
          ),
        }}
      />
    </>
  )
}

function DocSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}
