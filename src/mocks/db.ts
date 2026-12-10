/**
 * In-memory mock database persisted to localStorage.
 *
 * Only feature `api/` mock repositories use this (ESLint-enforced). It plays the
 * role of a backend: repositories validate with the domain engine, mutate here,
 * and hand back deep copies — exactly what a REST API would do.
 */
import type { Account, JournalEntry } from '@/domain/accounting'
import { L, type LocalizedText } from '@/lib/i18n-text'
import { DOC_PREFIXES, formatDocNumber, type DocKind } from '@/lib/numbering'
import { sleep } from '@/lib/utils'
import type {
  Case,
  Client,
  FirmSettings,
  Invoice,
  Partner,
  PaymentVoucher,
  Quote,
  Receipt,
  User,
} from '@/types'
import { buildSeedAccounts, SEED_ACCOUNT_AR, SEED_ACCOUNT_EN } from './seed/accounts'
import { buildSeedCases, buildSeedClients } from './seed/clients'
import {
  buildSeedInvoices,
  buildSeedPartners,
  buildSeedPayments,
  buildSeedQuotes,
  buildSeedReceipts,
} from './seed/documents'
import { buildSeedJournal } from './seed/journal'
import { seedSettings } from './seed/settings'
import { buildSeedUsers } from './seed/users'

const STORAGE_KEY = 'aadel-accounting-db'
/**
 * Bump when the stored shape changes. Versions listed in MIGRATIONS are upgraded
 * in place (user data kept); anything older is re-seeded.
 */
const SCHEMA_VERSION = 8

/** A user as the backend stores it: the public profile plus its credentials. */
export interface UserRecord extends User {
  passwordSalt: string
  passwordHash: string
}

export interface DbState {
  version: number
  settings: FirmSettings
  accounts: Account[]
  clients: Client[]
  cases: Case[]
  partners: Partner[]
  quotes: Quote[]
  invoices: Invoice[]
  receipts: Receipt[]
  payments: PaymentVoucher[]
  journalEntries: JournalEntry[]
  /** People who can sign in (passwords only as salted hashes). */
  users: UserRecord[]
  /** Document sequences, key = `${prefix}-${year}` → last used number. */
  counters: Record<string, number>
}

function seed(): DbState {
  const accounts = buildSeedAccounts()
  const journal = buildSeedJournal(accounts)
  return {
    version: SCHEMA_VERSION,
    settings: structuredClone(seedSettings),
    accounts,
    clients: buildSeedClients(),
    cases: buildSeedCases(),
    partners: buildSeedPartners(),
    quotes: buildSeedQuotes(),
    invoices: buildSeedInvoices(),
    receipts: buildSeedReceipts(),
    payments: buildSeedPayments(),
    journalEntries: journal.entries,
    users: buildSeedUsers(),
    counters: {
      ...journal.counters,
      CL: 4,
      'CS-2026': 3,
      'QUO-2026': 2,
      'INV-2026': 2,
      'RCV-2026': 1,
      'PAY-2026': 2,
    },
  }
}

/** In-place upgrades: MIGRATIONS[n] turns a version-n state into version n + 1. */
const MIGRATIONS: Record<number, (db: DbState) => void> = {
  // v5: configurable number prefixes; invoices gained a subject line.
  4: (db) => {
    db.settings.numbering = { ...db.settings.numbering, prefixes: { ...DOC_PREFIXES } }
    for (const inv of db.invoices) {
      if (inv.subject || !inv.quoteId) continue
      const title = db.quotes.find((q) => q.id === inv.quoteId)?.title
      if (title) inv.subject = title
    }
  },
  // v6: bilingual UI — English names for the seeded chart (only where the Arabic
  // name is still the seeded one), English firm address and licence authority.
  5: (db) => {
    for (const account of db.accounts) {
      const en = SEED_ACCOUNT_EN[account.code]
      if (!en || account.nameEn || SEED_ACCOUNT_AR[account.code] !== account.name) continue
      account.nameEn = en.name
      if (en.description && !account.descriptionEn) account.descriptionEn = en.description
    }
    db.settings.addressEn ??= seedSettings.addressEn
    db.settings.licenseAuthorityEn ??= seedSettings.licenseAuthorityEn
    const seededClients = new Map(buildSeedClients().map((c) => [c.id, c]))
    for (const client of db.clients) {
      const seeded = seededClients.get(client.id)
      if (seeded?.nameEn && !client.nameEn && seeded.name === client.name)
        client.nameEn = seeded.nameEn
    }
  },
  // v7: partners gained an English name.
  6: (db) => {
    const seeded = new Map(buildSeedPartners().map((p) => [p.id, p]))
    for (const partner of db.partners) {
      const seed = seeded.get(partner.id)
      if (seed?.nameEn && !partner.nameEn && seed.name === partner.name)
        partner.nameEn = seed.nameEn
    }
  },
  // v8: sign-in — the demo administrator.
  7: (db) => {
    db.users ??= buildSeedUsers()
  },
}

/** Upgrade a stored state to the current schema; null = too old, re-seed. */
export function migrate(db: DbState): DbState | null {
  while (db.version < SCHEMA_VERSION) {
    const step = MIGRATIONS[db.version]
    if (!step) return null
    step(db)
    db.version += 1
  }
  return db.version === SCHEMA_VERSION ? db : null
}

function hasStorage(): boolean {
  return typeof localStorage !== 'undefined'
}

function load(): DbState {
  if (hasStorage()) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const migrated = migrate(JSON.parse(raw) as DbState)
        if (migrated) return migrated
      }
    } catch {
      // Corrupt storage → fall through to a fresh seed.
    }
  }
  return seed()
}

let state: DbState | null = null

function current(): DbState {
  state ??= load()
  return state
}

function persist(): void {
  if (!hasStorage() || !state) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (error) {
    console.warn('Mock DB: could not persist to localStorage', error)
  }
}

/** Read a deep copy (callers can never mutate the store by accident). */
export function read<T>(select: (db: DbState) => T): T {
  return structuredClone(select(current()))
}

/**
 * Apply a mutation atomically: the mutator works on a draft copy; if it throws
 * (e.g. domain validation), nothing is saved.
 */
export function write<T>(mutate: (draft: DbState) => T): T {
  const draft = structuredClone(current())
  const result = mutate(draft)
  state = draft
  persist()
  return structuredClone(result)
}

/** Reserve the next sequential number without a year, e.g. client codes CL-0005. */
export function reserveCode(draft: DbState, prefix: string): string {
  const next = (draft.counters[prefix] ?? 0) + 1
  draft.counters[prefix] = next
  return `${prefix}-${String(next).padStart(draft.settings.numbering.padding, '0')}`
}

/** Prefix currently configured for a document kind. */
export function prefixFor(draft: Pick<DbState, 'settings'>, kind: DocKind): string {
  return draft.settings.numbering.prefixes[kind] || DOC_PREFIXES[kind]
}

/** Reserve the next sequential document number (inside a `write`). */
export function reserveNumber(draft: DbState, kind: DocKind, year: number): string {
  const prefix = prefixFor(draft, kind)
  const key = `${prefix}-${year}`
  const next = (draft.counters[key] ?? 0) + 1
  draft.counters[key] = next
  return formatDocNumber({ prefix, year, seq: next }, draft.settings.numbering.padding)
}

/** Restore demo data. */
export function resetDb(): void {
  state = seed()
  persist()
}

// ---------------------------------------------------------------------------
// Network simulation
// ---------------------------------------------------------------------------

const LATENCY = { min: 120, max: 420 }

/** Wrap a repository call with fake latency (and async semantics like a real API). */
export async function simulate<T>(fn: () => T): Promise<T> {
  if (import.meta.env.MODE !== 'test') {
    await sleep(LATENCY.min + Math.random() * (LATENCY.max - LATENCY.min))
  }
  return fn()
}

export class NotFoundError extends Error {
  readonly localized: LocalizedText
  constructor(what: LocalizedText) {
    const localized = L(`${what.ar} غير موجود`, `${what.en} not found`)
    super(localized.ar)
    this.name = 'NotFoundError'
    this.localized = localized
  }
}

// Keep tabs in sync: another tab changed the DB → drop our cache.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) state = null
  })
}
