import type { StatusMap } from '@/components/common'
import type { PaymentKind } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import type { ChequeInfo, ISODate, Id, PaymentMethod, PaymentVoucher, VoucherStatus } from '@/types'
import { L, type LocalizedText } from '@/lib/i18n'

export type { PaymentKind, PaymentVoucher }

export interface PaymentInput {
  date: ISODate
  kind: PaymentKind
  payee: string
  amount: Fils
  method: PaymentMethod
  payFromAccountId: Id
  debitAccountId?: Id
  vatAmount?: Fils
  clientId?: Id
  caseId?: Id
  cheque?: ChequeInfo
  reference?: string
  memo?: string
}

export const PAYMENT_KIND_COPY: Record<
  PaymentKind,
  { label: LocalizedText; hint: LocalizedText; trust: boolean; needsClient: boolean }
> = {
  office_expense: {
    label: L('مصروف مكتب', 'Office expense'),
    hint: L(
      'إيجار، رواتب، كهرباء، اشتراكات… من بنك أو صندوق المكتب.',
      'Rent, salaries, utilities, subscriptions… from a firm bank or cash account.',
    ),
    trust: false,
    needsClient: false,
  },
  court_fee_receivable: {
    label: L('رسوم محكمة على حساب الموكل', 'Court fees charged to the client'),
    hint: L(
      'يدفعها المكتب من أمواله وتُضاف إلى ما يستحق على الموكل (ذمم).',
      'The firm pays from its own money and adds it to what the client owes (receivables).',
    ),
    trust: false,
    needsClient: true,
  },
  court_fee_trust: {
    label: L('رسوم محكمة من أمانة الموكل', 'Court fees from client trust'),
    hint: L(
      'تُصرف من حساب الأمانات وتُخصم من رصيد أمانة الموكل — لا تتجاوز رصيده.',
      "Paid from the trust account and deducted from the client's trust balance — never more than the balance.",
    ),
    trust: true,
    needsClient: true,
  },
  trust_refund: {
    label: L('رد أمانة للموكل', 'Trust refund to client'),
    hint: L(
      'إعادة المتبقي من أمانة الموكل إليه من حساب الأمانات.',
      "Return the client's remaining trust money from the trust account.",
    ),
    trust: true,
    needsClient: true,
  },
  partner_drawing: {
    label: L('مسحوبات شريك', 'Partner drawing'),
    hint: L(
      'سحب الشريك من أموال المكتب — يُسجل على جاري الشريك.',
      "A partner's withdrawal of firm money — recorded on the partner's current account.",
    ),
    trust: false,
    needsClient: false,
  },
}

export const VOUCHER_STATUS_MAP = {
  posted: { label: L('مُرحّل', 'Posted'), variant: 'success' },
  cancelled: { label: L('ملغى', 'Cancelled'), variant: 'outline' },
} satisfies StatusMap<VoucherStatus>
