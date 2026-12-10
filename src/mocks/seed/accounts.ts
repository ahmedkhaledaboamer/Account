import type { Account, AccountType, SystemAccountTag } from '@/domain/accounting'

const NOW = '2026-01-01T00:00:00.000Z'

type SeedRow = [
  code: string,
  name: string,
  opts?: { group?: boolean; tag?: SystemAccountTag; description?: string },
]

const TYPES: Record<string, AccountType> = {
  '1': 'asset',
  '2': 'liability',
  '3': 'equity',
  '4': 'revenue',
  '5': 'expense',
}

/**
 * Chart of accounts for a UAE law firm (editable). Codes are hierarchical:
 * parent = longest existing code that prefixes the child.
 */
const ROWS: SeedRow[] = [
  ['1', 'الأصول', { group: true }],
  ['11', 'البنوك', { group: true, tag: 'bank', description: 'حسابات المكتب البنكية' }],
  ['1101', 'البنك — الحساب الجاري'],
  ['12', 'الصندوق', { group: true, tag: 'cash', description: 'النقدية في المكتب' }],
  ['1201', 'صندوق المكتب'],
  [
    '13',
    'العملاء — أتعاب مستحقة',
    { tag: 'receivables', description: 'أتعاب مستحقة على الموكلين (حسب الموكل)' },
  ],
  [
    '14',
    'أمانات العملاء — حساب بنكي منفصل',
    {
      tag: 'trust_bank',
      description: 'أموال الموكلين المودعة أمانةً — منفصلة تمامًا عن أموال المكتب',
    },
  ],
  [
    '15',
    'ضريبة القيمة المضافة — مدخلات',
    { tag: 'vat_input', description: 'ضريبة مستردة على المشتريات' },
  ],

  ['2', 'الالتزامات', { group: true }],
  ['21', 'الموردون', { tag: 'payables', description: 'مصروفات مستحقة للموردين' }],
  [
    '22',
    'أمانات الغير — أموال الموكلين',
    { tag: 'trust_liability', description: 'أموال موكلين واجبة الرد (حسب الموكل)' },
  ],
  ['23', 'الضرائب المستحقة', { group: true }],
  ['2301', 'ضريبة القيمة المضافة — مخرجات', { tag: 'vat_output' }],
  ['2302', 'ضريبة الشركات المستحقة', { tag: 'corporate_tax' }],
  ['24', 'المصروفات المستحقة', { group: true, tag: 'accrued_expenses' }],
  ['2401', 'إيجار مستحق'],
  ['2402', 'رواتب مستحقة'],

  ['3', 'حقوق الملكية', { group: true }],
  ['31', 'رأس المال', { tag: 'capital' }],
  [
    '32',
    'جاري الشركاء',
    { group: true, tag: 'partners_current', description: 'حساب فرعي لكل شريك' },
  ],
  ['3201', 'جاري المالك — عادل آل علي'],
  ['33', 'أرباح العام', { tag: 'current_year_earnings' }],

  ['4', 'الإيرادات', { group: true }],
  ['41', 'أتعاب القضايا', { group: true, tag: 'fees_revenue' }],
  ['4101', 'أتعاب قضايا مدنية'],
  ['4102', 'أتعاب قضايا جنائية'],
  ['4103', 'أتعاب قضايا تجارية'],
  ['4104', 'أتعاب قضايا أحوال شخصية'],
  ['42', 'الاستشارات القانونية'],
  ['43', 'صياغة العقود'],
  ['44', 'التوثيق والتصديق'],

  ['5', 'المصروفات', { group: true }],
  ['51', 'الرواتب والمحامون المتدربون'],
  ['52', 'إيجار المكتب'],
  ['53', 'رسوم المحاكم والدمغات', { tag: 'court_fees' }],
  ['54', 'الانتقالات والسفر'],
  ['55', 'المصروفات الإدارية', { group: true }],
  ['5501', 'كهرباء ومياه'],
  ['5502', 'إنترنت واتصالات'],
  ['5503', 'مصروفات إدارية أخرى'],
  ['56', 'الرسوم الحكومية والتراخيص'],
]

/** English names (and descriptions) for the seeded chart, by code. */
export const SEED_ACCOUNT_EN: Record<string, { name: string; description?: string }> = {
  '1': { name: 'Assets' },
  '11': { name: 'Banks', description: "The firm's bank accounts" },
  '1101': { name: 'Bank — current account' },
  '12': { name: 'Cash', description: 'Cash held at the office' },
  '1201': { name: 'Office cash' },
  '13': { name: 'Clients — fees receivable', description: 'Fees owed by clients (per client)' },
  '14': {
    name: 'Client trust — segregated bank account',
    description: "Client money held in trust — fully separate from the firm's money",
  },
  '15': { name: 'VAT — input', description: 'Recoverable VAT on purchases' },
  '2': { name: 'Liabilities' },
  '21': { name: 'Suppliers', description: 'Amounts owed to suppliers' },
  '22': {
    name: 'Client trust funds — due to clients',
    description: 'Client money to be returned (per client)',
  },
  '23': { name: 'Taxes payable' },
  '2301': { name: 'VAT — output' },
  '2302': { name: 'Corporate tax payable' },
  '24': { name: 'Accrued expenses' },
  '2401': { name: 'Accrued rent' },
  '2402': { name: 'Accrued salaries' },
  '3': { name: 'Equity' },
  '31': { name: 'Capital' },
  '32': { name: "Partners' current accounts", description: 'One sub-account per partner' },
  '3201': { name: "Owner's current account — Aadel Al Ali" },
  '33': { name: 'Current year earnings' },
  '4': { name: 'Revenue' },
  '41': { name: 'Case fees' },
  '4101': { name: 'Civil case fees' },
  '4102': { name: 'Criminal case fees' },
  '4103': { name: 'Commercial case fees' },
  '4104': { name: 'Personal status case fees' },
  '42': { name: 'Legal consultations' },
  '43': { name: 'Contract drafting' },
  '44': { name: 'Notarization & attestation' },
  '5': { name: 'Expenses' },
  '51': { name: 'Salaries & trainee lawyers' },
  '52': { name: 'Office rent' },
  '53': { name: 'Court fees & stamps' },
  '54': { name: 'Transport & travel' },
  '55': { name: 'Administrative expenses' },
  '5501': { name: 'Electricity & water' },
  '5502': { name: 'Internet & telecom' },
  '5503': { name: 'Other administrative expenses' },
  '56': { name: 'Government fees & licences' },
}

/** Seeded Arabic name per code (used to add English names to stored charts safely). */
export const SEED_ACCOUNT_AR: Record<string, string> = Object.fromEntries(
  ROWS.map(([code, name]) => [code, name]),
)

export const accountId = (code: string) => `acc_${code}`

export function buildSeedAccounts(): Account[] {
  const codes = ROWS.map(([code]) => code)
  return ROWS.map(([code, name, opts = {}]) => {
    const parentCode = codes
      .filter((c) => c !== code && code.startsWith(c))
      .sort((a, b) => b.length - a.length)[0]
    const type = TYPES[code[0] ?? '']
    if (!type) throw new Error(`Bad seed code ${code}`)
    const en = SEED_ACCOUNT_EN[code]
    return {
      id: accountId(code),
      code,
      name,
      ...(en ? { nameEn: en.name } : {}),
      type,
      parentId: parentCode ? accountId(parentCode) : null,
      isGroup: opts.group ?? false,
      isActive: true,
      ...(opts.tag ? { tag: opts.tag } : {}),
      ...(opts.description ? { description: opts.description } : {}),
      ...(en?.description ? { descriptionEn: en.description } : {}),
      createdAt: NOW,
      updatedAt: NOW,
    }
  })
}
