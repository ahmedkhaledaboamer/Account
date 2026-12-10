import {
  A4Page,
  DocAmountInWords,
  DocHeader,
  DocMoney,
  DocNotes,
  DocParty,
  DocSignatures,
  DocStamp,
  DocTable,
  DocTotals,
} from '@/components/print'
import { SecondaryName } from '@/components/common'
import type { Case, Client, FirmSettings } from '@/types'
import { useFormat } from '@/lib/use-format'
import type { InvoiceDetail } from '../types'
import { displayName, getLang, t } from '@/lib/i18n'

interface InvoiceDocumentProps {
  invoice: InvoiceDetail
  firm: FirmSettings
  client?: Client
  kase?: Case
}

/** A4 RTL tax invoice (فاتورة ضريبية) — UAE: supplier TRN, VAT amount in AED. */
export function InvoiceDocument({ invoice, firm, client, kase }: InvoiceDocumentProps) {
  const f = useFormat()
  const isTax = invoice.vat.enabled
  return (
    <A4Page>
      <DocHeader
        firm={firm}
        title={isTax ? t('فاتورة ضريبية', 'Tax invoice') : t('فاتورة', 'Invoice')}
        titleEn={isTax ? 'Tax Invoice' : 'Invoice'}
        badge={
          invoice.status === 'cancelled' ? (
            <DocStamp>{t('ملغاة', 'Cancelled')}</DocStamp>
          ) : invoice.status === 'draft' ? (
            <DocStamp tone="gray">{t('مسودة', 'Draft')}</DocStamp>
          ) : null
        }
        meta={[
          [t('رقم الفاتورة', 'Invoice no.'), invoice.number ?? '—'],
          [t('تاريخ الفاتورة', 'Invoice date'), f.date(invoice.date)],
          [t('تاريخ الاستحقاق', 'Due date'), f.date(invoice.dueDate)],
          [t('العملة', 'Currency'), t('درهم إماراتي (AED)', 'UAE dirham (AED)')],
        ]}
      />

      <div className="mb-5 grid grid-cols-2 gap-4">
        <DocParty
          label={t('فاتورة إلى', 'Bill to')}
          lines={[
            client && displayName(client),
            // the name in the other language as a second line
            client && <SecondaryName entity={client} />,
            client?.address,
            client?.trn && (
              <>
                {t('الرقم الضريبي:', 'TRN:')} <span className="num">{client.trn}</span>
              </>
            ),
            client?.phone && <span dir="ltr">{client.phone}</span>,
          ]}
        />
        <DocParty
          label={t('بخصوص', 'Re')}
          lines={
            kase
              ? [
                  invoice.subject ?? kase.title,
                  <span className="num">
                    {t('ملف رقم', 'File no.')} {kase.fileNo}
                  </span>,
                  kase.courtCaseNo && (
                    <span className="num">
                      {t('الدعوى', 'Case')} {kase.courtCaseNo}
                    </span>
                  ),
                  kase.court,
                ]
              : [invoice.subject ?? t('خدمات قانونية', 'Legal services')]
          }
        />
      </div>

      <DocTable
        head={[
          { label: '#', className: 'w-8 text-center' },
          { label: t('البيان', 'Description') },
          { label: t('المبلغ (د.إ)', 'Amount (AED)'), className: 'w-36 text-end' },
        ]}
        rows={invoice.lines.map((l, i) => [
          <span className="num">{i + 1}</span>,
          l.description,
          <DocMoney value={l.amount} />,
        ])}
      />

      <DocTotals
        rows={[
          [t('الإجمالي قبل الضريبة', 'Subtotal'), invoice.totals.subtotal],
          [
            isTax
              ? t(
                  `ضريبة القيمة المضافة ${invoice.vat.rateBp / 100}%`,
                  `VAT ${invoice.vat.rateBp / 100}%`,
                )
              : t('ضريبة القيمة المضافة (غير مطبقة)', 'VAT (not applied)'),
            invoice.totals.vat,
          ],
          ...(invoice.paid > 0
            ? ([[t('المسدد', 'Paid'), invoice.paid]] as [string, typeof invoice.paid][])
            : []),
        ]}
        total={invoice.paid > 0 ? invoice.balance : invoice.totals.total}
        totalLabel={
          invoice.paid > 0
            ? t('المتبقي المستحق', 'Balance due')
            : t('الإجمالي المستحق شامل الضريبة', 'Total due incl. VAT')
        }
      />
      <DocAmountInWords amount={invoice.totals.total} />

      {invoice.notes && <DocNotes title={t('ملاحظات', 'Notes')}>{invoice.notes}</DocNotes>}
      <DocNotes title={t('طريقة السداد', 'Payment method')}>
        {t('تحويل بنكي أو شيك باسم «', 'Bank transfer or cheque payable to “')}
        {getLang() === 'en' ? firm.nameEn || firm.nameAr : firm.nameAr}
        {t(
          '». يُرجى ذكر رقم الفاتورة عند السداد.',
          '”. Please quote the invoice number when paying.',
        )}
      </DocNotes>

      <DocSignatures
        labels={[t('المحاسب', 'Accountant'), t('توقيع وختم المكتب', 'Firm signature and stamp')]}
      />
    </A4Page>
  )
}
