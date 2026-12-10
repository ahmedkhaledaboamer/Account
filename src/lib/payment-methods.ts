import type { PaymentMethod } from '@/types'
import { L, type LocalizedText, t } from '@/lib/i18n'

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, LocalizedText> = {
  cash: L('نقدًا', 'Cash'),
  bank_transfer: L('تحويل بنكي', 'Bank transfer'),
  cheque: L('شيك', 'Cheque'),
  card: L('بطاقة', 'Card'),
}

export const PAYMENT_METHOD_OPTIONS = (Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map(
  (value) => ({
    value,
    label: PAYMENT_METHOD_LABELS[value],
  }),
)

/** Display name of a payment method in the current language. */
export function paymentMethodLabel(method: PaymentMethod): string {
  return t(PAYMENT_METHOD_LABELS[method])
}
