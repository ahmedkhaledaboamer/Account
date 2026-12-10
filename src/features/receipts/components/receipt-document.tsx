import {
  A4Page,
  DocAmountInWords,
  DocHeader,
  DocMoney,
  DocNotes,
  DocSignatures,
  DocStamp,
  DocTable,
} from '@/components/print'
import { PAYMENT_METHOD_LABELS } from '@/lib/payment-methods'
import { useFormat } from '@/lib/use-format'
import type { Account } from '@/domain/accounting'
import type { Case, Client, FirmSettings } from '@/types'
import { RECEIPT_PURPOSE_LABELS, type ReceiptDetail } from '../types'
import { displayName, t } from '@/lib/i18n'

interface ReceiptDocumentProps {
  receipt: ReceiptDetail
  firm: FirmSettings
  client?: Client
  kase?: Case
  depositAccount?: Pick<Account, 'name'>
}

export function ReceiptDocument({
  receipt: r,
  firm,
  client,
  kase,
  depositAccount,
}: ReceiptDocumentProps) {
  const f = useFormat()
  const isTrust = r.purpose === 'trust'
  return (
    <A4Page>
      <DocHeader
        firm={firm}
        title={t('سند قبض', 'Receipt voucher')}
        titleEn="Receipt Voucher"
        badge={r.status === 'cancelled' ? <DocStamp>{t('ملغى', 'Cancelled')}</DocStamp> : null}
        meta={[
          [t('رقم السند', 'Voucher no.'), r.number],
          [t('التاريخ', 'Date'), f.date(r.date)],
          [t('طريقة الدفع', 'Payment method'), t(PAYMENT_METHOD_LABELS[r.method])],
          [t('نوع القبض', 'Receipt type'), t(RECEIPT_PURPOSE_LABELS[r.purpose])],
        ]}
      />

      <div className="mb-5 flex items-center justify-between rounded border-2 border-neutral-800 px-4 py-3">
        <span className="text-[11pt] font-semibold">{t('المبلغ', 'Amount')}</span>
        <DocMoney value={r.amount} className="text-[18pt] font-bold" />
      </div>

      <dl className="mb-4 grid grid-cols-[9rem_1fr] gap-y-2.5 text-[10.5pt]">
        <dt className="text-neutral-600">{t('استلمنا من السيد/ة', 'Received from Mr/Ms')}</dt>
        <dd className="border-b border-dotted border-neutral-400 font-semibold">
          {client ? displayName(client) : ''}
        </dd>
        <dt className="text-neutral-600">{t('مبلغًا وقدره', 'The sum of')}</dt>
        <dd className="border-b border-dotted border-neutral-400">
          <DocAmountInWords amount={r.amount} bare />
        </dd>
        <dt className="text-neutral-600">{t('وذلك عن', 'For')}</dt>
        <dd className="border-b border-dotted border-neutral-400">
          {r.memo ??
            (isTrust
              ? t(
                  'أمانة لحساب مصروفات القضية (تُحفظ في حساب أمانات الموكلين المنفصل)',
                  'Trust money for case expenses (held in the separate client trust account)',
                )
              : t(
                  'سداد أتعاب محاماة واستشارات قانونية',
                  'Payment of legal fees and consultations',
                ))}
          {kase && (
            <span className="num">
              {' '}
              {t('— ملف', '— file')} {kase.fileNo}: {kase.title}
            </span>
          )}
        </dd>
        {r.cheque && (
          <>
            <dt className="text-neutral-600">{t('بيانات الشيك', 'Cheque details')}</dt>
            <dd className="num border-b border-dotted border-neutral-400">
              {t('رقم', 'No.')} {r.cheque.number} — {r.cheque.bank} {t('— يستحق', '— due')}{' '}
              {f.date(r.cheque.dueDate)}
            </dd>
          </>
        )}
        {r.reference && (
          <>
            <dt className="text-neutral-600">{t('المرجع', 'Reference')}</dt>
            <dd className="num border-b border-dotted border-neutral-400">{r.reference}</dd>
          </>
        )}
        {depositAccount && (
          <>
            <dt className="text-neutral-600">{t('أُودع في', 'Deposited to')}</dt>
            <dd className="border-b border-dotted border-neutral-400">
              {displayName(depositAccount)}
            </dd>
          </>
        )}
      </dl>

      {!isTrust && r.allocationsView.length > 0 && (
        <DocTable
          head={[
            { label: t('سداد للفاتورة', 'Payment for invoice') },
            { label: t('المبلغ (د.إ)', 'Amount (AED)'), className: 'w-40 text-end' },
          ]}
          rows={[
            ...r.allocationsView.map((a) => [
              <span className="num">{a.invoiceNumber}</span>,
              <DocMoney value={a.amount} />,
            ]),
            ...(r.onAccount > 0
              ? [[t('دفعة تحت الحساب', 'Payment on account'), <DocMoney value={r.onAccount} />]]
              : []),
          ]}
        />
      )}

      {isTrust && (
        <DocNotes title={t('تنبيه', 'Note')}>
          {t(
            'هذا المبلغ أمانة مملوكة للموكل، ولا يُعد من إيرادات المكتب، ويُصرف فقط على مصروفات القضية أو يُرد للموكل.',
            "This amount is trust money owned by the client. It isn't firm revenue and is only spent on the case's expenses or refunded to the client.",
          )}
        </DocNotes>
      )}
      {r.status === 'cancelled' && r.cancelReason && (
        <DocNotes title={t('سبب الإلغاء', 'Reason for cancelling')}>{r.cancelReason}</DocNotes>
      )}

      <DocSignatures
        labels={[
          t('المستلم (المحاسب)', 'Received by (accountant)'),
          t('توقيع الموكل / المسلِّم', 'Signature of client / payer'),
        ]}
      />
    </A4Page>
  )
}
