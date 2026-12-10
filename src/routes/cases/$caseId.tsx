import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  FileSignatureIcon,
  FileTextIcon,
  GavelIcon,
  HandCoinsIcon,
  ReceiptIcon,
  ShieldCheckIcon,
} from 'lucide-react'
import { z } from 'zod'
import { NewDocumentMenu } from '@/components/common'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CaseProfile, useCase } from '@/features/cases'
import { InvoicesList } from '@/features/invoices'
import { LinkedEntries, StatementView, useCaseFinancials } from '@/features/journal'
import { ClientTrustLedger } from '@/features/trust'
import { t } from '@/lib/i18n'

const TABS = ['movements', 'invoices', 'statement', 'trust'] as const
const searchSchema = z.object({ tab: z.enum(TABS).optional().catch(undefined) })

export const Route = createFileRoute('/cases/$caseId')({
  validateSearch: searchSchema,
  component: CasePage,
})

function CasePage() {
  const { caseId } = Route.useParams()
  const { tab = 'movements' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const kase = useCase(caseId)
  const { financials, isPending } = useCaseFinancials()
  const openEntry = (entryId: string) =>
    void navigate({ to: '/journal/$entryId', params: { entryId } })
  const title = kase.data ? `${kase.data.fileNo} — ${kase.data.title}` : ''

  return (
    <>
      <Link
        to="/cases"
        className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowRightIcon className="size-4 ltr:rotate-180" />
        {t('القضايا', 'Cases')}
      </Link>
      <CaseProfile
        caseId={caseId}
        financials={financials?.get(caseId)}
        financialsLoading={isPending}
        onOpenClient={(clientId) =>
          void navigate({ to: '/clients/$clientId', params: { clientId } })
        }
        actions={
          kase.data && (
            <NewDocumentMenu
              items={(() => {
                const clientId = kase.data.clientId
                return [
                  {
                    label: t('عرض سعر', 'Quote'),
                    icon: FileSignatureIcon,
                    onSelect: () =>
                      void navigate({ to: '/quotes/new', search: { clientId, caseId } }),
                  },
                  {
                    label: t('فاتورة أتعاب', 'Fee invoice'),
                    icon: FileTextIcon,
                    onSelect: () =>
                      void navigate({ to: '/invoices/new', search: { clientId, caseId } }),
                  },
                  {
                    label: t('سند قبض — سداد أتعاب', 'Receipt voucher — fee payment'),
                    icon: ReceiptIcon,
                    separatorBefore: true,
                    onSelect: () =>
                      void navigate({ to: '/receipts/new', search: { clientId, purpose: 'fees' } }),
                  },
                  {
                    label: t('سند قبض — إيداع أمانة', 'Receipt voucher — trust deposit'),
                    icon: ShieldCheckIcon,
                    trust: true,
                    onSelect: () =>
                      void navigate({
                        to: '/receipts/new',
                        search: { clientId, purpose: 'trust' },
                      }),
                  },
                  {
                    label: t('رسوم محكمة على حساب الموكل', 'Court fees charged to the client'),
                    icon: GavelIcon,
                    separatorBefore: true,
                    onSelect: () =>
                      void navigate({
                        to: '/payments/new',
                        search: { clientId, caseId, kind: 'court_fee_receivable' },
                      }),
                  },
                  {
                    label: t('رسوم محكمة من الأمانة', 'Court fees from trust'),
                    icon: HandCoinsIcon,
                    trust: true,
                    onSelect: () =>
                      void navigate({
                        to: '/payments/new',
                        search: { clientId, caseId, kind: 'court_fee_trust' },
                      }),
                  },
                ]
              })()}
            />
          )
        }
      >
        {kase.data && (
          <Tabs
            value={tab}
            onValueChange={(v) =>
              void navigate({ search: { tab: v as (typeof TABS)[number] }, replace: true })
            }
          >
            <TabsList className="no-print mb-4">
              <TabsTrigger value="movements">
                {t('الحركات المالية', 'Financial activity')}
              </TabsTrigger>
              <TabsTrigger value="invoices">{t('الفواتير', 'Invoices')}</TabsTrigger>
              <TabsTrigger value="statement">{t('كشف حساب القضية', 'Case statement')}</TabsTrigger>
              <TabsTrigger value="trust">{t('أمانات القضية', 'Case trust')}</TabsTrigger>
            </TabsList>
            <TabsContent value="movements">
              <LinkedEntries
                caseId={caseId}
                caption={t(`قيود ${title}`, `Entries — ${title}`)}
                onOpenEntry={openEntry}
              />
            </TabsContent>
            <TabsContent value="invoices">
              <InvoicesList
                caseId={caseId}
                onOpen={(invoiceId) =>
                  void navigate({ to: '/invoices/$invoiceId', params: { invoiceId } })
                }
                onNew={() =>
                  void navigate({
                    to: '/invoices/new',
                    search: { clientId: kase.data.clientId, caseId },
                  })
                }
              />
            </TabsContent>
            <TabsContent value="statement">
              <StatementView
                kind="receivable"
                caseId={caseId}
                title={title}
                onOpenEntry={openEntry}
              />
            </TabsContent>
            <TabsContent value="trust">
              <ClientTrustLedger
                clientId={kase.data.clientId}
                caseId={caseId}
                title={title}
                onOpenEntry={openEntry}
              />
            </TabsContent>
          </Tabs>
        )}
      </CaseProfile>
    </>
  )
}
