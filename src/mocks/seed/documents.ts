import { fromDirhams } from '@/lib/money'
import type { Invoice, Partner, PaymentVoucher, Quote, Receipt } from '@/types'
import { accountId } from './accounts'
import { SEED_IDS } from './ids'

const C = SEED_IDS.clients
const K = SEED_IDS.cases
const D = SEED_IDS.documents
const at = (date: string) => `${date}T09:00:00.000Z`
const VAT = { enabled: true, rateBp: 500 }

export function buildSeedQuotes(): Quote[] {
  return [
    {
      id: D.quoteNour,
      number: 'QUO-2026-0001',
      clientId: C.nourTrading,
      caseId: K.nourCommercial,
      caseType: 'commercial',
      title: 'أتعاب الدعوى التجارية — مطالبة بقيمة بضائع',
      date: '2026-09-05',
      validUntil: '2026-09-30',
      lines: [
        {
          id: 'ql_nour_1',
          description: 'أتعاب الدعوى التجارية — المرحلة الابتدائية',
          amount: fromDirhams(20_000),
          revenueAccountId: accountId('4103'),
        },
      ],
      vat: VAT,
      installments: [
        { dueDate: '2026-09-20', amount: fromDirhams(10_500), note: 'عند التوقيع' },
        { dueDate: '2026-12-15', amount: fromDirhams(10_500), note: 'عند صدور الحكم الابتدائي' },
      ],
      terms: 'لا تشمل الأتعاب رسوم المحاكم والخبرة، وتُسدد من أمانة الموكل أو تُضاف إلى حسابه.',
      status: 'accepted',
      invoiceId: D.invoiceNour,
      createdAt: at('2026-09-05'),
      updatedAt: at('2026-09-15'),
    },
    {
      id: D.quoteUfuq,
      number: 'QUO-2026-0002',
      clientId: C.ufuqContracting,
      title: 'مراجعة وصياغة عقود المقاولات من الباطن',
      date: '2026-11-28',
      validUntil: '2026-12-31',
      lines: [
        {
          id: 'ql_ufuq_1',
          description: 'مراجعة العقد الرئيسي وإبداء الرأي القانوني',
          amount: fromDirhams(4_000),
          revenueAccountId: accountId('42'),
        },
        {
          id: 'ql_ufuq_2',
          description: 'صياغة نموذج عقد مقاولة من الباطن (عربي/إنجليزي)',
          amount: fromDirhams(8_000),
          revenueAccountId: accountId('43'),
        },
      ],
      vat: VAT,
      installments: [
        { dueDate: '2026-12-15', amount: fromDirhams(6_300), note: 'دفعة مقدمة 50%' },
        { dueDate: '2027-01-15', amount: fromDirhams(6_300), note: 'عند التسليم' },
      ],
      status: 'sent',
      createdAt: at('2026-11-28'),
      updatedAt: at('2026-11-28'),
    },
  ]
}

export function buildSeedInvoices(): Invoice[] {
  return [
    {
      id: D.invoiceNour,
      number: 'INV-2026-0001',
      clientId: C.nourTrading,
      caseId: K.nourCommercial,
      quoteId: D.quoteNour,
      subject: 'أتعاب الدعوى التجارية — مطالبة بقيمة بضائع',
      date: '2026-09-15',
      dueDate: '2026-10-15',
      lines: [
        {
          id: 'il_nour_1',
          description: 'أتعاب الدعوى التجارية — المرحلة الابتدائية',
          amount: fromDirhams(20_000),
          revenueAccountId: accountId('4103'),
        },
      ],
      vat: VAT,
      status: 'issued',
      journalEntryId: D.invoiceNourJe,
      issuedAt: at('2026-09-15'),
      createdAt: at('2026-09-15'),
      updatedAt: at('2026-09-15'),
    },
    {
      id: D.invoiceAhmed,
      number: 'INV-2026-0002',
      clientId: C.ahmedKhalid,
      caseId: K.ahmedCivil,
      date: '2026-10-15',
      dueDate: '2026-11-14',
      lines: [
        {
          id: 'il_ahmed_1',
          description: 'أتعاب دعوى التعويض — الدفعة الأولى',
          amount: fromDirhams(15_000),
          revenueAccountId: accountId('4101'),
        },
      ],
      vat: VAT,
      status: 'issued',
      journalEntryId: D.invoiceAhmedJe,
      issuedAt: at('2026-10-15'),
      createdAt: at('2026-10-15'),
      updatedAt: at('2026-10-15'),
    },
  ]
}

export function buildSeedReceipts(): Receipt[] {
  return [
    {
      id: D.receiptNour,
      number: 'RCV-2026-0001',
      date: '2026-09-20',
      purpose: 'fees',
      clientId: C.nourTrading,
      caseId: K.nourCommercial,
      amount: fromDirhams(10_500),
      method: 'bank_transfer',
      reference: 'FT-26092001',
      depositAccountId: accountId('1101'),
      allocations: [
        { invoiceId: D.invoiceNour, caseId: K.nourCommercial, amount: fromDirhams(10_500) },
      ],
      status: 'posted',
      journalEntryId: D.receiptNourJe,
      createdAt: at('2026-09-20'),
      updatedAt: at('2026-09-20'),
    },
  ]
}

export function buildSeedPayments(): PaymentVoucher[] {
  return [
    {
      id: D.paymentDewa,
      number: 'PAY-2026-0001',
      date: '2026-11-05',
      kind: 'office_expense',
      payee: 'هيئة كهرباء ومياه دبي (ديوا)',
      amount: fromDirhams(892.5),
      vatAmount: fromDirhams(42.5),
      method: 'bank_transfer',
      payFromAccountId: accountId('1101'),
      debitAccountId: accountId('5501'),
      memo: 'فاتورة كهرباء ومياه — أكتوبر',
      status: 'posted',
      journalEntryId: D.paymentDewaJe,
      createdAt: at('2026-11-05'),
      updatedAt: at('2026-11-05'),
    },
    {
      id: D.paymentDrawing,
      number: 'PAY-2026-0002',
      date: '2026-11-20',
      kind: 'partner_drawing',
      payee: 'عادل عبيد مبارك آل علي',
      amount: fromDirhams(5_000),
      method: 'bank_transfer',
      payFromAccountId: accountId('1101'),
      debitAccountId: accountId('3201'),
      partnerId: SEED_IDS.partners.owner,
      memo: 'مسحوبات شخصية للمالك',
      status: 'posted',
      journalEntryId: D.paymentDrawingJe,
      createdAt: at('2026-11-20'),
      updatedAt: at('2026-11-20'),
    },
  ]
}

export function buildSeedPartners(): Partner[] {
  return [
    {
      id: SEED_IDS.partners.owner,
      name: 'عادل عبيد مبارك آل علي',
      nameEn: 'Aadel Obaid Mobarak Al Ali',
      accountId: accountId('3201'),
      sharePercent: 100,
      isActive: true,
    },
  ]
}
