/**
 * Per-client and per-case financial summaries derived from posted journal lines
 * tagged with clientId / caseId. Firm money (receivables, revenue, expenses) and
 * client trust money are always reported in separate fields — never netted.
 */
import { fils, type Fils } from '@/lib/money'
import type { Id } from '@/types'
import { indexAccounts, isUnderTag } from './tree'
import type { Account, JournalEntry, JournalLine } from './types'

export interface ClientSummary {
  /** Fees owed by the client to the firm (receivables, debit balance). */
  receivable: Fils
  /** Money the firm holds for the client (trust liability, credit balance). */
  trust: Fils
}

export interface CaseFinancials {
  /** Fee revenue recognised on the case (net of VAT). */
  revenue: Fils
  /** Firm expenses booked to the case. */
  expenses: Fils
  /** revenue − expenses. */
  profit: Fils
  /** Invoiced to the client (receivable debits, VAT included). */
  billed: Fils
  /** Collected or settled against those invoices (receivable credits). */
  collected: Fils
  /** billed − collected. */
  outstanding: Fils
  /** Client trust money received for / spent on the case (kept apart from firm money). */
  trustReceived: Fils
  trustSpent: Fils
}

export const EMPTY_CLIENT_SUMMARY: ClientSummary = { receivable: fils(0), trust: fils(0) }

export const EMPTY_CASE_FINANCIALS: CaseFinancials = {
  revenue: fils(0),
  expenses: fils(0),
  profit: fils(0),
  billed: fils(0),
  collected: fils(0),
  outstanding: fils(0),
  trustReceived: fils(0),
  trustSpent: fils(0),
}

type Classifier = (line: JournalLine) => 'receivable' | 'trust' | 'revenue' | 'expense' | null

function classifier(accounts: readonly Account[]): Classifier {
  const byId = indexAccounts(accounts)
  const cache = new Map<Id, ReturnType<Classifier>>()
  return (line) => {
    if (cache.has(line.accountId)) return cache.get(line.accountId) ?? null
    const account = byId.get(line.accountId)
    let kind: ReturnType<Classifier> = null
    if (account) {
      if (isUnderTag(account, byId, 'receivables')) kind = 'receivable'
      else if (isUnderTag(account, byId, 'trust_liability')) kind = 'trust'
      else if (account.type === 'revenue') kind = 'revenue'
      else if (account.type === 'expense') kind = 'expense'
    }
    cache.set(line.accountId, kind)
    return kind
  }
}

function postedLines(entries: readonly JournalEntry[]) {
  return entries.filter((e) => e.status === 'posted').flatMap((e) => e.lines)
}

export function clientSummaries(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
): Map<Id, ClientSummary> {
  const kindOf = classifier(accounts)
  const out = new Map<Id, { receivable: number; trust: number }>()
  for (const line of postedLines(entries)) {
    if (!line.clientId) continue
    const kind = kindOf(line)
    if (kind !== 'receivable' && kind !== 'trust') continue
    const s = out.get(line.clientId) ?? { receivable: 0, trust: 0 }
    if (kind === 'receivable') s.receivable += line.debit - line.credit
    else s.trust += line.credit - line.debit
    out.set(line.clientId, s)
  }
  return new Map(
    [...out].map(([id, s]) => [id, { receivable: fils(s.receivable), trust: fils(s.trust) }]),
  )
}

export function caseFinancials(
  accounts: readonly Account[],
  entries: readonly JournalEntry[],
): Map<Id, CaseFinancials> {
  const kindOf = classifier(accounts)
  const acc = new Map<Id, Record<keyof CaseFinancials, number>>()
  for (const line of postedLines(entries)) {
    if (!line.caseId) continue
    const kind = kindOf(line)
    if (!kind) continue
    const f = acc.get(line.caseId) ?? { ...EMPTY_CASE_FINANCIALS }
    switch (kind) {
      case 'revenue':
        f.revenue += line.credit - line.debit
        break
      case 'expense':
        f.expenses += line.debit - line.credit
        break
      case 'receivable':
        f.billed += line.debit
        f.collected += line.credit
        break
      case 'trust':
        f.trustReceived += line.credit
        f.trustSpent += line.debit
        break
    }
    acc.set(line.caseId, f)
  }
  return new Map(
    [...acc].map(([id, f]) => [
      id,
      {
        revenue: fils(f.revenue),
        expenses: fils(f.expenses),
        profit: fils(f.revenue - f.expenses),
        billed: fils(f.billed),
        collected: fils(f.collected),
        outstanding: fils(f.billed - f.collected),
        trustReceived: fils(f.trustReceived),
        trustSpent: fils(f.trustSpent),
      },
    ]),
  )
}
