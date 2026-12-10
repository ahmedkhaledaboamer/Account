import { describe, expect, it } from 'vitest'
import { AccountingError } from '@/domain/accounting'
import { fils } from '@/lib/money'
import { SEED_IDS } from '@/mocks'
import { createMockJournalRepository } from './mock-journal-repository'

const repo = createMockJournalRepository()
const line = (accountId: string, debit: number, credit: number, extra = {}) => ({
  accountId,
  debit: fils(debit),
  credit: fils(credit),
  ...extra,
})

describe('mock journal repository', () => {
  it('saves unbalanced drafts but refuses to post them, without burning numbers', async () => {
    const draft = await repo.createDraft({
      date: '2026-12-05',
      memo: 'مسودة غير متوازنة',
      lines: [line('acc_52', 1000, 0), line('acc_1101', 0, 900)],
    })
    expect(draft.status).toBe('draft')
    await expect(repo.post(draft.id)).rejects.toBeInstanceOf(AccountingError)

    await repo.updateDraft(draft.id, {
      ...draft,
      lines: [line('acc_52', 1000, 0), line('acc_1101', 0, 1000)],
    })
    const posted = await repo.post(draft.id)
    const all = await repo.list()
    const numbers = all.map((e) => e.number).filter(Boolean)
    // Sequence continues without gaps despite the failed post.
    expect(posted.number).toBe(`JE-2026-${String(numbers.length).padStart(4, '0')}`)
  })

  it('posted entries cannot be edited or deleted', async () => {
    const e = await repo.createAndPost({
      date: '2026-12-06',
      memo: 'قيد',
      lines: [line('acc_54', 500, 0), line('acc_1201', 0, 500)],
    })
    await expect(repo.updateDraft(e.id, { date: e.date, memo: 'x', lines: [] })).rejects.toThrow(
      /مُرحّل/,
    )
    await expect(repo.deleteDraft(e.id)).rejects.toThrow(/مُرحّل/)
  })

  it('blocks a trust withdrawal larger than the client balance', async () => {
    // Seed: Mariam holds 8,000 AED in trust.
    await expect(
      repo.createAndPost({
        date: '2026-12-07',
        memo: 'صرف من الأمانة',
        lines: [
          line('acc_22', 900_000, 0, { clientId: SEED_IDS.clients.mariamSaeed }),
          line('acc_14', 0, 900_000),
        ],
      }),
    ).rejects.toThrow(/لا يكفي/)
  })

  it('reverses an entry and the ledger nets to zero', async () => {
    const e = await repo.createAndPost({
      date: '2026-12-08',
      memo: 'قيد للعكس',
      lines: [line('acc_5503', 2500, 0), line('acc_1201', 0, 2500)],
    })
    const { reversal, original } = await repo.reverse(e.id, { date: '2026-12-08' })
    expect(original.reversedById).toBe(reversal.id)
    const ledger = await repo.getLedger('acc_5503', { from: '2026-12-08', to: '2026-12-08' })
    expect(ledger.closing - ledger.opening).toBe(0)
    await expect(repo.reverse(e.id, { date: '2026-12-09' })).rejects.toThrow(/من قبل/)
  })

  it('trial balance stays balanced', async () => {
    expect((await repo.getTrialBalance({})).isBalanced).toBe(true)
  })
})
