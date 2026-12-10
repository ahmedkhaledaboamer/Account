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
import { CASE_TYPE_LABELS } from '@/features/cases'
import { useFormat } from '@/lib/use-format'
import { SecondaryName } from '@/components/common'
import type { Case, Client, FirmSettings } from '@/types'
import type { QuoteSummary } from '../types'
import { displayName, t } from '@/lib/i18n'

export function QuoteDocument({
  quote,
  firm,
  client,
  kase,
}: {
  quote: QuoteSummary
  firm: FirmSettings
  client?: Client
  kase?: Case
}) {
  const f = useFormat()
  return (
    <A4Page>
      <DocHeader
        firm={firm}
        title={t('عرض أتعاب', 'Fee quote')}
        titleEn="Fee Proposal"
        badge={
          quote.displayStatus === 'rejected' ? (
            <DocStamp>{t('مرفوض', 'Rejected')}</DocStamp>
          ) : quote.displayStatus === 'expired' ? (
            <DocStamp tone="gray">{t('منتهي الصلاحية', 'Expired')}</DocStamp>
          ) : null
        }
        meta={[
          [t('رقم العرض', 'Quote no.'), quote.number],
          [t('التاريخ', 'Date'), f.date(quote.date)],
          [t('صالح حتى', 'Valid until'), f.date(quote.validUntil)],
          [t('العملة', 'Currency'), t('درهم إماراتي (AED)', 'UAE dirham (AED)')],
        ]}
      />
      <div className="mb-5 grid grid-cols-2 gap-4">
        <DocParty
          label={t('السادة', 'To')}
          lines={[
            client && displayName(client),
            // the name in the other language as a second line
            client && <SecondaryName entity={client} />,
            client?.address,
            client?.phone && <span dir="ltr">{client.phone}</span>,
          ]}
        />
        <DocParty
          label={t('الموضوع', 'Subject')}
          lines={[
            quote.title,
            quote.caseType &&
              t(
                `نوع القضية: ${t(CASE_TYPE_LABELS[quote.caseType])}`,
                `Case type: ${t(CASE_TYPE_LABELS[quote.caseType])}`,
              ),
            kase && (
              <span className="num">
                {t('ملف رقم', 'File no.')} {kase.fileNo}
              </span>
            ),
            kase?.court,
          ]}
        />
      </div>

      <p className="mb-3 text-[10pt]">
        {t(
          'تحية طيبة وبعد، يسرنا أن نقدم لكم عرض الأتعاب التالي نظير الخدمات القانونية المذكورة أدناه:',
          'Dear Sir/Madam, we are pleased to submit the following fee quote for the legal services described below:',
        )}
      </p>

      <DocTable
        head={[
          { label: '#', className: 'w-8 text-center' },
          { label: t('الخدمة', 'Service') },
          { label: t('الأتعاب (د.إ)', 'Fees (AED)'), className: 'w-36 text-end' },
        ]}
        rows={quote.lines.map((l, i) => [
          <span className="num">{i + 1}</span>,
          l.description,
          <DocMoney value={l.amount} />,
        ])}
      />
      <DocTotals
        rows={[
          [t('الإجمالي قبل الضريبة', 'Subtotal'), quote.totals.subtotal],
          [
            quote.vat.enabled
              ? t(
                  `ضريبة القيمة المضافة ${quote.vat.rateBp / 100}%`,
                  `VAT ${quote.vat.rateBp / 100}%`,
                )
              : t('ضريبة القيمة المضافة (غير مطبقة)', 'VAT (not applied)'),
            quote.totals.vat,
          ],
        ]}
        total={quote.totals.total}
        totalLabel={t('إجمالي الأتعاب', 'Total fees')}
      />
      <DocAmountInWords amount={quote.totals.total} />

      {quote.installments.length > 0 && (
        <section className="print-avoid-break mt-5">
          <p className="mb-1 text-[10pt] font-semibold">{t('طريقة الدفع', 'Payment method')}</p>
          <DocTable
            head={[
              { label: t('الدفعة', 'Installment'), className: 'w-16 text-center' },
              { label: t('تاريخ الاستحقاق', 'Due date'), className: 'w-36' },
              { label: t('البيان', 'Description') },
              { label: t('المبلغ (د.إ)', 'Amount (AED)'), className: 'w-36 text-end' },
            ]}
            rows={quote.installments.map((i, idx) => [
              <span className="num">{idx + 1}</span>,
              <span className="num">{f.date(i.dueDate)}</span>,
              i.note ?? '',
              <DocMoney value={i.amount} />,
            ])}
          />
        </section>
      )}

      {quote.terms && (
        <DocNotes title={t('الشروط والأحكام', 'Terms and conditions')}>{quote.terms}</DocNotes>
      )}
      {quote.notes && <DocNotes title={t('ملاحظات', 'Notes')}>{quote.notes}</DocNotes>}

      <DocSignatures
        labels={[
          t('عن المكتب', 'For the firm'),
          t('موافقة الموكل وتوقيعه', "Client's acceptance and signature"),
        ]}
      />
    </A4Page>
  )
}
