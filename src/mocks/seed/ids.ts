/** Stable ids shared by seed data (clients, cases, journal lines, partners). */
export const SEED_IDS = {
  clients: {
    nourTrading: 'cl_nour_trading',
    ahmedKhalid: 'cl_ahmed_khalid',
    mariamSaeed: 'cl_mariam_saeed',
    ufuqContracting: 'cl_ufuq_contracting',
  },
  cases: {
    nourCommercial: 'cs_nour_commercial',
    ahmedCivil: 'cs_ahmed_civil',
    mariamFamily: 'cs_mariam_family',
  },
  documents: {
    quoteNour: 'quo_seed_nour',
    quoteUfuq: 'quo_seed_ufuq',
    invoiceNour: 'inv_seed_nour',
    invoiceNourJe: 'je_inv_nour',
    invoiceAhmed: 'inv_seed_ahmed',
    invoiceAhmedJe: 'je_inv_ahmed',
    receiptNour: 'rcv_seed_nour',
    receiptNourJe: 'je_rcv_nour',
    paymentDewa: 'pay_seed_dewa',
    paymentDewaJe: 'je_pay_dewa',
    paymentDrawing: 'pay_seed_drawing',
    paymentDrawingJe: 'je_pay_drawing',
  },
  partners: {
    owner: 'pt_owner',
  },
  users: {
    admin: 'usr_admin',
  },
} as const
