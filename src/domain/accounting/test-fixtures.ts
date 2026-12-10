/** Shared fixtures for accounting tests (not shipped in the app bundle). */
import { fils } from '@/lib/money'
import type { Account, AccountType, JournalEntry, JournalLine, SystemAccountTag } from './types'

const NOW = '2026-01-01T00:00:00.000Z'

function acc(
  id: string,
  code: string,
  name: string,
  type: AccountType,
  parentId: string | null,
  opts: { group?: boolean; tag?: SystemAccountTag; active?: boolean } = {},
): Account {
  return {
    id,
    code,
    name,
    type,
    parentId,
    isGroup: opts.group ?? false,
    isActive: opts.active ?? true,
    ...(opts.tag ? { tag: opts.tag } : {}),
    createdAt: NOW,
    updatedAt: NOW,
  }
}

export const accounts: Account[] = [
  acc('assets', '1', 'الأصول', 'asset', null, { group: true }),
  acc('banks', '11', 'البنوك', 'asset', 'assets', { group: true, tag: 'bank' }),
  acc('bank', '1101', 'البنك الرئيسي', 'asset', 'banks'),
  acc('cash', '12', 'الصندوق', 'asset', 'assets', { tag: 'cash' }),
  acc('ar', '13', 'العملاء', 'asset', 'assets', { tag: 'receivables' }),
  acc('trustBank', '14', 'حساب الأمانات البنكي', 'asset', 'assets', { tag: 'trust_bank' }),
  acc('vatIn', '15', 'ضريبة مدخلات', 'asset', 'assets', { tag: 'vat_input' }),
  acc('liab', '2', 'الالتزامات', 'liability', null, { group: true }),
  acc('trust', '22', 'أمانات الغير', 'liability', 'liab', { tag: 'trust_liability' }),
  acc('vatOut', '23', 'ضريبة مخرجات', 'liability', 'liab', { tag: 'vat_output' }),
  acc('equity', '3', 'حقوق الملكية', 'equity', null, { group: true }),
  acc('capital', '31', 'رأس المال', 'equity', 'equity', { tag: 'capital' }),
  acc('partners', '32', 'جاري الشركاء', 'equity', 'equity', {
    group: true,
    tag: 'partners_current',
  }),
  acc('owner', '3201', 'جاري المالك', 'equity', 'partners'),
  acc('rev', '4', 'الإيرادات', 'revenue', null, { group: true }),
  acc('fees', '41', 'أتعاب القضايا', 'revenue', 'rev', { group: true }),
  acc('civil', '4101', 'مدني', 'revenue', 'fees'),
  acc('consult', '42', 'استشارات', 'revenue', 'rev'),
  acc('exp', '5', 'المصروفات', 'expense', null, { group: true }),
  acc('rent', '52', 'الإيجار', 'expense', 'exp'),
  acc('old', '53', 'حساب موقوف', 'expense', 'exp', { active: false }),
]

let lineSeq = 0
export function line(
  accountId: string,
  debit: number,
  credit: number,
  extra: Partial<JournalLine> = {},
): JournalLine {
  lineSeq++
  return { id: `l${lineSeq}`, accountId, debit: fils(debit), credit: fils(credit), ...extra }
}

export function entry(
  id: string,
  date: string,
  lines: JournalLine[],
  extra: Partial<JournalEntry> = {},
): JournalEntry {
  return {
    id,
    number: `JE-2026-${id.padStart(4, '0')}`,
    date,
    memo: `قيد ${id}`,
    status: 'posted',
    source: { type: 'manual' },
    lines,
    createdAt: NOW,
    updatedAt: NOW,
    ...extra,
  }
}
