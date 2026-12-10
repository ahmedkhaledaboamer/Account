import type { ReactNode } from 'react'
import {
  A4Page,
  DocAmountInWords,
  DocHeader,
  DocMoney,
  DocNotes,
  DocSignatures,
  DocStamp,
} from '@/components/print'
import type { Account } from '@/domain/accounting'
import { PAYMENT_METHOD_LABELS } from '@/lib/payment-methods'
import { useFormat } from '@/lib/use-format'
import type { Case, Client, FirmSettings } from '@/types'
import { PAYMENT_KIND_COPY, type PaymentVoucher } from '../types'
import { displayName, L, type LocalizedText, t } from '@/lib/i18n'

interface PaymentDocumentProps {
  voucher: PaymentVoucher
  firm: FirmSettings
  client?: Client
  kase?: Case
  payFrom?: Pick<Account, 'name' | 'nameEn'>
  debitAccount?: Pick<Account, 'name' | 'nameEn'>
}

const DEFAULT_PURPOSE: Record<PaymentVoucher['kind'], LocalizedText> = {
  office_expense: L('مصروفات تشغيل المكتب', 'Office operating expenses'),
  court_fee_receivable: L(
    'رسوم محكمة ودمغات نيابة عن الموكل (تُستحق على الموكل)',
    'Court and stamp fees on behalf of the client (charged to the client)',
  ),
  court_fee_trust: L(
    'رسوم محكمة ودمغات نيابة عن الموكل (خصمًا من أمانته)',
    'Court and stamp fees on behalf of the client (paid from their trust)',
  ),
  trust_refund: L('رد المتبقي من أمانة الموكل', "Refund of the client's remaining trust money"),
  partner_drawing: L('مسحوبات شخصية للشريك', "Partner's personal drawings"),
}

export function PaymentDocument({
  voucher: p,
  firm,
  client,
  kase,
  payFrom,
  debitAccount,
}: PaymentDocumentProps) {
  const f = useFormat()
  const copy = PAYMENT_KIND_COPY[p.kind]
  const row = (label: string, value: ReactNode, className?: string) => (
    <>
      <dt className="text-neutral-600">{label}</dt>
      <dd className={`border-b border-dotted border-neutral-400 ${className ?? ''}`}>{value}</dd>
    </>
  )
  return (
    <A4Page>
      <DocHeader
        firm={firm}
        title={t('سند صرف', 'Payment voucher')}
        titleEn="Payment Voucher"
        badge={p.status === 'cancelled' ? <DocStamp>{t('ملغى', 'Cancelled')}</DocStamp> : null}
        meta={[
          [t('رقم السند', 'Voucher no.'), p.number],
          [t('التاريخ', 'Date'), f.date(p.date)],
          [t('طريقة الدفع', 'Payment method'), t(PAYMENT_METHOD_LABELS[p.method])],
          [t('نوع الصرف', 'Payment type'), t(copy.label)],
        ]}
      />

      <div className="mb-5 flex items-center justify-between rounded border-2 border-neutral-800 px-4 py-3">
        <span className="text-[11pt] font-semibold">{t('المبلغ', 'Amount')}</span>
        <DocMoney value={p.amount} className="text-[18pt] font-bold" />
      </div>

      <dl className="mb-4 grid grid-cols-[9rem_1fr] gap-y-2.5 text-[10.5pt]">
        {row(t('صرفنا إلى السيد/ة', 'Paid to Mr/Ms'), p.payee, 'font-semibold')}
        {row(t('مبلغًا وقدره', 'The sum of'), <DocAmountInWords amount={p.amount} bare />)}
        {row(t('وذلك عن', 'For'), t(p.memo ?? DEFAULT_PURPOSE[p.kind]))}
        {client && row(t('لحساب الموكل', 'On behalf of client'), displayName(client))}
        {kase &&
          row(
            t('القضية', 'Case'),
            <span className="num">
              {t('ملف', 'File')} {kase.fileNo}: {kase.title}
            </span>,
          )}
        {debitAccount &&
          row(
            p.kind === 'partner_drawing'
              ? t('جاري الشريك', "Partner's current account")
              : t('حساب المصروف', 'Expense account'),
            displayName(debitAccount),
          )}
        {p.vatAmount
          ? row(t('منها ضريبة مدخلات', 'Of which input VAT'), <DocMoney value={p.vatAmount} />)
          : null}
        {p.cheque &&
          row(
            t('بيانات الشيك', 'Cheque details'),
            <span className="num">
              {t('رقم', 'No.')} {p.cheque.number} — {p.cheque.bank} {t('— يستحق', '— due')}{' '}
              {f.date(p.cheque.dueDate)}
            </span>,
          )}
        {p.reference && row(t('المرجع', 'Reference'), <span className="num">{p.reference}</span>)}
        {payFrom && row(t('صُرف من', 'Paid from'), displayName(payFrom))}
      </dl>

      {copy.trust && (
        <DocNotes title={t('تنبيه', 'Note')}>
          {t(
            'صُرف هذا المبلغ من أموال الموكل المودعة أمانةً لدى المكتب، وليس من أموال المكتب، ويُخصم من رصيد أمانته.',
            "This amount was paid from the client's money held in trust by the firm, not from the firm's own money, and is deducted from the client's trust balance.",
          )}
        </DocNotes>
      )}
      {p.status === 'cancelled' && p.cancelReason && (
        <DocNotes title={t('سبب الإلغاء', 'Reason for cancelling')}>{p.cancelReason}</DocNotes>
      )}

      <DocSignatures
        labels={[
          t('المحاسب', 'Accountant'),
          t('المعتمد', 'Approved by'),
          t('توقيع المستلم', "Recipient's signature"),
        ]}
      />
    </A4Page>
  )
}
