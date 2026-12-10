import {
  indexAccounts,
  postEntry,
  reverseEntry,
  type Account,
  type JournalEntry,
  type JournalLine,
} from '@/domain/accounting'
import { fromDirhams } from '@/lib/money'
import { formatDocNumber } from '@/lib/numbering'
import type { ISODate } from '@/types'
import { accountId } from './accounts'
import { SEED_IDS } from './ids'

type L = [code: string, debitAed: number, creditAed: number, extra?: Partial<JournalLine>]

const C = SEED_IDS.clients
const K = SEED_IDS.cases
const P = SEED_IDS.partners
const D = SEED_IDS.documents

/** Sample 2026 books so ledger/journal screens have realistic data. */
const ENTRIES: {
  date: ISODate
  memo: string
  lines: L[]
  source?: JournalEntry['source']['type']
  /** Originating document (invoice, receipt, payment voucher). */
  doc?: Required<Pick<JournalEntry['source'], 'type' | 'id' | 'number'>>
  id?: string
  draft?: boolean
}[] = [
  {
    date: '2026-01-01',
    memo: 'قيد افتتاحي — رأس المال المودع',
    source: 'opening',
    lines: [
      ['1101', 150_000, 0],
      ['1201', 5_000, 0],
      ['31', 0, 155_000],
    ],
  },
  {
    date: '2026-03-03',
    memo: 'رسوم إصدار الرخصة المهنية رقم 1610430 — إيصال 17123738',
    lines: [
      ['56', 1_020, 0],
      ['1101', 0, 1_020],
    ],
  },
  {
    date: '2026-03-10',
    memo: 'إيجار المكتب (ربع سنوي)',
    lines: [
      ['52', 40_000, 0],
      ['1101', 0, 40_000],
    ],
  },
  {
    date: '2026-04-15',
    memo: 'استشارة قانونية نقدًا (قبل التسجيل الضريبي)',
    lines: [
      ['1201', 8_000, 0],
      ['42', 0, 8_000],
    ],
  },
  {
    date: '2026-06-30',
    memo: 'رواتب يونيو',
    lines: [
      ['51', 12_000, 0],
      ['1101', 0, 12_000],
    ],
  },
  {
    date: '2026-09-15',
    id: D.invoiceNourJe,
    doc: { type: 'invoice', id: D.invoiceNour, number: 'INV-2026-0001' },
    memo: 'فاتورة INV-2026-0001 — شركة النور للتجارة',
    lines: [
      ['13', 21_000, 0, { clientId: C.nourTrading, caseId: SEED_IDS.cases.nourCommercial }],
      [
        '4103',
        0,
        20_000,
        {
          clientId: C.nourTrading,
          caseId: SEED_IDS.cases.nourCommercial,
          memo: 'أتعاب الدعوى التجارية — المرحلة الابتدائية',
        },
      ],
      ['2301', 0, 1_000, { memo: 'ضريبة القيمة المضافة 5%' }],
    ],
  },
  {
    date: '2026-09-20',
    id: D.receiptNourJe,
    doc: { type: 'receipt', id: D.receiptNour, number: 'RCV-2026-0001' },
    memo: 'سند قبض RCV-2026-0001 — شركة النور للتجارة',
    lines: [
      ['1101', 10_500, 0],
      ['13', 0, 10_500, { clientId: C.nourTrading, caseId: K.nourCommercial }],
    ],
  },
  {
    date: '2026-10-01',
    memo: 'إيداع أمانة من أحمد خالد لمصروفات الدعوى',
    source: 'trust',
    lines: [
      ['14', 25_000, 0],
      ['22', 0, 25_000, { clientId: C.ahmedKhalid, caseId: K.ahmedCivil }],
    ],
  },
  {
    date: '2026-10-12',
    memo: 'رسوم قيد دعوى — خصمًا من أمانة أحمد خالد',
    source: 'trust',
    lines: [
      ['22', 3_500, 0, { clientId: C.ahmedKhalid, caseId: K.ahmedCivil }],
      ['14', 0, 3_500],
    ],
  },
  {
    date: '2026-10-15',
    id: D.invoiceAhmedJe,
    doc: { type: 'invoice', id: D.invoiceAhmed, number: 'INV-2026-0002' },
    memo: 'فاتورة INV-2026-0002 — أحمد خالد المنصوري',
    lines: [
      ['13', 15_750, 0, { clientId: C.ahmedKhalid, caseId: K.ahmedCivil }],
      [
        '4101',
        0,
        15_000,
        {
          clientId: C.ahmedKhalid,
          caseId: K.ahmedCivil,
          memo: 'أتعاب دعوى التعويض — الدفعة الأولى',
        },
      ],
      ['2301', 0, 750, { memo: 'ضريبة القيمة المضافة 5%' }],
    ],
  },
  {
    date: '2026-10-20',
    memo: 'إيداع أمانة من مريم سعيد',
    source: 'trust',
    lines: [
      ['14', 8_000, 0],
      ['22', 0, 8_000, { clientId: C.mariamSaeed, caseId: K.mariamFamily }],
    ],
  },
  {
    date: '2026-11-05',
    id: D.paymentDewaJe,
    doc: { type: 'payment', id: D.paymentDewa, number: 'PAY-2026-0001' },
    memo: 'سند صرف PAY-2026-0001 — فاتورة كهرباء ومياه أكتوبر',
    lines: [
      ['5501', 850, 0],
      ['15', 42.5, 0],
      ['1101', 0, 892.5],
    ],
  },
  {
    date: '2026-11-10',
    memo: 'انتقالات — حضور جلسة قضية شركة النور',
    lines: [
      ['54', 300, 0, { clientId: C.nourTrading, caseId: K.nourCommercial }],
      ['1201', 0, 300],
    ],
  },
  {
    date: '2026-11-20',
    id: D.paymentDrawingJe,
    doc: { type: 'payment', id: D.paymentDrawing, number: 'PAY-2026-0002' },
    memo: 'سند صرف PAY-2026-0002 — مسحوبات شخصية للمالك',
    lines: [
      ['3201', 5_000, 0, { partnerId: P.owner }],
      ['1101', 0, 5_000],
    ],
  },
  {
    date: '2026-11-25',
    memo: 'انتقالات — جلسة محكمة دبي (قيد خاطئ)',
    lines: [
      ['54', 700, 0],
      ['1201', 0, 700],
    ],
  },
  {
    date: '2026-12-02',
    memo: 'اشتراك إنترنت — ديسمبر (مسودة لم تُرحّل)',
    draft: true,
    lines: [
      ['5502', 399, 0],
      ['1101', 0, 399],
    ],
  },
]

export interface SeedJournal {
  entries: JournalEntry[]
  /** Last used JE sequence per year. */
  counters: Record<string, number>
}

export function buildSeedJournal(accounts: Account[]): SeedJournal {
  const byId = indexAccounts(accounts)
  const counters: Record<string, number> = {}
  let lineSeq = 0
  const nextNumber = (date: ISODate) => {
    const year = Number(date.slice(0, 4))
    const key = `JE-${year}`
    counters[key] = (counters[key] ?? 0) + 1
    return formatDocNumber({ prefix: 'JE', year, seq: counters[key] })
  }

  const entries: JournalEntry[] = ENTRIES.map((e, i) => {
    const now = `${e.date}T09:00:00.000Z`
    const draft: JournalEntry = {
      id: e.id ?? `je_seed_${i + 1}`,
      number: null,
      date: e.date,
      memo: e.memo,
      status: 'draft',
      source: e.doc ?? { type: e.source ?? 'manual' },
      lines: e.lines.map(([code, debit, credit, extra]) => ({
        id: `jl_seed_${++lineSeq}`,
        accountId: accountId(code),
        debit: fromDirhams(debit),
        credit: fromDirhams(credit),
        ...extra,
      })),
      createdAt: now,
      updatedAt: now,
    }
    return e.draft ? draft : postEntry(draft, { number: nextNumber(e.date), now, accounts: byId })
  })

  // Demonstrate correction by reversal: reverse the mistaken travel entry.
  const wrongIndex = entries.findIndex((e) => e.memo.includes('قيد خاطئ'))
  const wrong = entries[wrongIndex]
  if (wrong) {
    const { reversal, original } = reverseEntry(wrong, {
      id: 'je_seed_reversal_1',
      number: nextNumber('2026-11-26'),
      date: '2026-11-26',
      memo: 'عكس قيد الانتقالات المسجل بالخطأ',
      now: '2026-11-26T09:00:00.000Z',
      newLineId: () => `jl_seed_${++lineSeq}`,
    })
    entries[wrongIndex] = original
    entries.push(reversal)
  }
  return { entries, counters }
}
