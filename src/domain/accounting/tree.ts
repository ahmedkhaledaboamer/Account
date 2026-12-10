/** Chart-of-accounts hierarchy helpers. */
import type { Id } from '@/types'
import { L, type Lang, pickName } from '@/lib/i18n-text'
import { issue, type AccountingIssue } from './errors'
import { TYPE_ROOT_CODE, type Account, type SystemAccountTag } from './types'

export interface AccountNode {
  account: Account
  depth: number
  children: AccountNode[]
}

export function compareCodes(a: string, b: string): number {
  return a.localeCompare(b, 'en', { numeric: false })
}

export function indexAccounts(accounts: readonly Account[]): Map<Id, Account> {
  return new Map(accounts.map((a) => [a.id, a]))
}

/** Build a code-sorted forest. Orphans (missing parent) are treated as roots. */
export function buildAccountTree(accounts: readonly Account[]): AccountNode[] {
  const byParent = new Map<Id | null, Account[]>()
  const ids = new Set(accounts.map((a) => a.id))
  for (const a of accounts) {
    const key = a.parentId && ids.has(a.parentId) ? a.parentId : null
    const list = byParent.get(key) ?? []
    list.push(a)
    byParent.set(key, list)
  }
  const build = (parentId: Id | null, depth: number): AccountNode[] =>
    (byParent.get(parentId) ?? [])
      .slice()
      .sort((x, y) => compareCodes(x.code, y.code))
      .map((account) => ({ account, depth, children: build(account.id, depth + 1) }))
  return build(null, 0)
}

export interface FlatAccountRow {
  account: Account
  depth: number
  hasChildren: boolean
  /** Ancestor ids from root to direct parent. */
  path: Id[]
}

/** Depth-first flattening (keeps code order) — for tree tables. */
export function flattenTree(nodes: readonly AccountNode[], path: Id[] = []): FlatAccountRow[] {
  return nodes.flatMap((n) => [
    { account: n.account, depth: n.depth, hasChildren: n.children.length > 0, path },
    ...flattenTree(n.children, [...path, n.account.id]),
  ])
}

/** All descendant ids (not including `id`). */
export function descendantIds(accounts: readonly Account[], id: Id): Set<Id> {
  const children = new Map<Id, Id[]>()
  for (const a of accounts) {
    if (!a.parentId) continue
    children.set(a.parentId, [...(children.get(a.parentId) ?? []), a.id])
  }
  const out = new Set<Id>()
  const stack = [...(children.get(id) ?? [])]
  while (stack.length) {
    const next = stack.pop()
    if (next === undefined || out.has(next)) continue
    out.add(next)
    stack.push(...(children.get(next) ?? []))
  }
  return out
}

/** Ancestor chain from the direct parent up to the root. */
export function ancestors(account: Account, byId: ReadonlyMap<Id, Account>): Account[] {
  const out: Account[] = []
  const seen = new Set<Id>()
  let current = account.parentId ? byId.get(account.parentId) : undefined
  while (current && !seen.has(current.id)) {
    out.push(current)
    seen.add(current.id)
    current = current.parentId ? byId.get(current.parentId) : undefined
  }
  return out
}

/** True when the account or one of its ancestors carries `tag`. */
export function isUnderTag(
  account: Account,
  byId: ReadonlyMap<Id, Account>,
  tag: SystemAccountTag,
): boolean {
  return account.tag === tag || ancestors(account, byId).some((a) => a.tag === tag)
}

/** Ids of every account carrying `tag` and all their descendants. */
export function accountIdsUnderTag(accounts: readonly Account[], tag: SystemAccountTag): Set<Id> {
  const out = new Set<Id>()
  for (const a of accounts) {
    if (a.tag !== tag) continue
    out.add(a.id)
    for (const d of descendantIds(accounts, a.id)) out.add(d)
  }
  return out
}

/** "11 — البنوك" / "11 — Banks" style label. */
export function accountLabel(
  account: Pick<Account, 'code' | 'name' | 'nameEn'>,
  lang: Lang = 'ar',
): string {
  return `${account.code} — ${pickName(account, lang)}`
}

/**
 * Next free child code: level-1 parents ("1") get 2-digit children ("11"…),
 * deeper parents get +2 digits ("11" → "1101", "1101" → "110101").
 */
export function suggestChildCode(
  parent: Pick<Account, 'code'>,
  siblings: readonly Pick<Account, 'code'>[],
): string {
  const suffixLength = parent.code.length === 1 ? 1 : 2
  const used = siblings
    .map((s) => s.code)
    .filter((c) => c.startsWith(parent.code) && c.length === parent.code.length + suffixLength)
    .map((c) => Number(c.slice(parent.code.length)))
  const next = (used.length ? Math.max(...used) : 0) + 1
  return parent.code + String(next).padStart(suffixLength, '0')
}

export interface AccountDraft {
  id?: Id
  code: string
  name: string
  type: Account['type']
  parentId: Id | null
}

/** Structural validation for create/update of an account. */
export function validateAccount(
  draft: AccountDraft,
  accounts: readonly Account[],
): AccountingIssue[] {
  const issues: AccountingIssue[] = []
  const byId = indexAccounts(accounts)
  if (!/^\d{1,10}$/.test(draft.code))
    issues.push(
      issue(
        'INVALID_CODE',
        L('كود الحساب يجب أن يتكون من أرقام فقط', 'The account code must contain digits only'),
      ),
    )
  if (accounts.some((a) => a.code === draft.code && a.id !== draft.id))
    issues.push(
      issue('DUPLICATE_CODE', L('كود الحساب مستخدم بالفعل', 'This account code is already in use')),
    )

  if (draft.parentId) {
    const parent = byId.get(draft.parentId)
    if (!parent)
      issues.push(
        issue('ACCOUNT_NOT_FOUND', L('الحساب الأب غير موجود', 'Parent account not found')),
      )
    else {
      if (!parent.isGroup)
        issues.push(
          issue(
            'PARENT_NOT_GROUP',
            L(
              'الحساب الأب يجب أن يكون حسابًا تجميعيًا',
              'The parent account must be a group account',
            ),
          ),
        )
      if (parent.type !== draft.type)
        issues.push(
          issue(
            'TYPE_MISMATCH',
            L(
              'نوع الحساب يجب أن يطابق نوع الحساب الأب',
              "The account type must match the parent account's type",
            ),
          ),
        )
      if (!draft.code.startsWith(parent.code) || draft.code.length <= parent.code.length)
        issues.push(
          issue(
            'CODE_NOT_UNDER_PARENT',
            L(
              `كود الحساب يجب أن يبدأ بكود الحساب الأب (${parent.code})`,
              `The account code must start with the parent's code (${parent.code})`,
            ),
          ),
        )
      if (
        draft.id &&
        (draft.parentId === draft.id || descendantIds(accounts, draft.id).has(draft.parentId))
      )
        issues.push(
          issue(
            'PARENT_NOT_GROUP',
            L(
              'لا يمكن نقل الحساب تحت نفسه أو أحد فروعه',
              "An account can't be moved under itself or one of its sub-accounts",
            ),
          ),
        )
    }
  } else if (!draft.code.startsWith(TYPE_ROOT_CODE[draft.type])) {
    issues.push(
      issue(
        'TYPE_MISMATCH',
        L(
          `حسابات هذا النوع تبدأ بالرقم ${TYPE_ROOT_CODE[draft.type]}`,
          `Accounts of this type start with ${TYPE_ROOT_CODE[draft.type]}`,
        ),
      ),
    )
  }
  return issues
}

/** Can this account be deactivated? (needs zero balance & no active children; system accounts never.) */
export function deactivationIssues(
  account: Account,
  accounts: readonly Account[],
  hasNonZeroBalance: boolean,
): AccountingIssue[] {
  const issues: AccountingIssue[] = []
  if (account.tag)
    issues.push(
      issue(
        'SYSTEM_ACCOUNT',
        L('لا يمكن إيقاف حساب أساسي يعتمد عليه النظام', "A system account can't be deactivated"),
      ),
    )
  if (hasNonZeroBalance)
    issues.push(
      issue(
        'HAS_BALANCE',
        L(
          'لا يمكن إيقاف حساب له رصيد. صفِّر الرصيد أولًا.',
          "An account with a balance can't be deactivated. Bring the balance to zero first.",
        ),
      ),
    )
  if (accounts.some((a) => a.parentId === account.id && a.isActive))
    issues.push(
      issue(
        'HAS_ACTIVE_CHILDREN',
        L('أوقف الحسابات الفرعية أولًا', 'Deactivate its sub-accounts first'),
      ),
    )
  return issues
}
