import type { TrustTransactionKind } from '@/domain/accounting'
import type { Fils } from '@/lib/money'
import type { ISODate, Id } from '@/types'
import { L, type LocalizedText } from '@/lib/i18n'

export type { TrustTransactionKind }

export interface TrustTransactionInput {
  kind: TrustTransactionKind
  clientId: Id
  caseId?: Id
  date: ISODate
  amount: Fils
  /** Trust bank account (client money). */
  trustAccountId: Id
  /** apply_to_fees: firm bank/cash account receiving the fees. */
  firmAccountId?: Id
  memo?: string
  reference?: string
}

export const TRUST_KIND_COPY: Record<
  TrustTransactionKind,
  {
    label: LocalizedText
    title: LocalizedText
    description: LocalizedText
    defaultMemo: LocalizedText
    outflow: boolean
  }
> = {
  deposit: {
    label: L('إيداع أمانة', 'Trust deposit'),
    title: L('إيداع أمانة من الموكل', 'Trust deposit from the client'),
    description: L(
      'مبلغ يسلمه الموكل للمكتب ليُصرف على قضيته (رسوم، خبرة، كفالات…). يُسجل في حساب الأمانات المنفصل.',
      'Money the client gives the firm to spend on their case (fees, experts, guarantees…). Recorded in the separate trust account.',
    ),
    defaultMemo: L('إيداع أمانة', 'Trust deposit'),
    outflow: false,
  },
  disbursement: {
    label: L('صرف من الأمانة', 'Pay from trust'),
    title: L('صرف نيابةً عن الموكل', 'Pay on behalf of the client'),
    description: L(
      'دفع رسوم محكمة أو مصروفات للقضية من أمانة الموكل نفسه — لا يُعد مصروفًا على المكتب.',
      "Pay court fees or case expenses from the client's own trust money — not a firm expense.",
    ),
    defaultMemo: L('صرف من الأمانة نيابة عن الموكل', 'Paid from trust on behalf of the client'),
    outflow: true,
  },
  refund: {
    label: L('رد أمانة', 'Trust refund'),
    title: L('رد الأمانة للموكل', 'Refund trust to the client'),
    description: L(
      'إعادة المتبقي من الأمانة إلى الموكل.',
      'Return the remaining trust money to the client.',
    ),
    defaultMemo: L('رد أمانة للموكل', 'Trust refund to client'),
    outflow: true,
  },
  apply_to_fees: {
    label: L('تحويل لسداد الأتعاب', 'Apply to fees'),
    title: L('تحويل من الأمانة لسداد أتعاب المكتب', "Transfer from trust to pay the firm's fees"),
    description: L(
      'بموافقة الموكل الكتابية: يُخصم من أمانته ويُسدد ما عليه من أتعاب، وتنتقل الأموال من حساب الأمانات إلى حساب المكتب.',
      "With the client's written consent: deducted from their trust to settle the fees they owe, and the money moves from the trust account to the firm's account.",
    ),
    defaultMemo: L('تحويل من الأمانة لسداد أتعاب مستحقة', 'Transfer from trust to settle fees due'),
    outflow: true,
  },
}
