import { Money } from '@/components/common'
import type { Fils } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { StatementLine } from '../types'
import { t } from '@/lib/i18n'

interface StatementTableProps {
  caption: string
  lines: StatementLine[]
  total: { label: string; amount: Fils }
  /** Trust-money section: rendered in the trust color. */
  trust?: boolean
  emptyText?: string
  onOpenAccount?: (accountId: string) => void
}

/** One section of a financial statement: indented account tree + total row. */
export function StatementTable({
  caption,
  lines,
  total,
  trust,
  emptyText = t('لا توجد أرصدة', 'No balances'),
  onOpenAccount,
}: StatementTableProps) {
  return (
    <table className="w-full text-sm print:text-[9.5pt]">
      <caption className="mb-1 text-start text-base font-semibold print:text-[11pt]">
        <span className={cn(trust && 'text-trust')}>{caption}</span>
      </caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">{t('الحساب', 'Account')}</th>
          <th scope="col">{t('المبلغ', 'Amount')}</th>
        </tr>
      </thead>
      <tbody>
        {lines.length === 0 && (
          <tr>
            <td colSpan={2} className="py-2 text-muted-foreground">
              {emptyText}
            </td>
          </tr>
        )}
        {lines.map((l) => (
          <tr
            key={l.id}
            className={cn('border-b border-dashed last:border-0', l.isGroup && 'font-medium')}
          >
            <td className="py-1.5" style={{ paddingInlineStart: `${l.depth * 1.25}rem` }}>
              {l.accountId && onOpenAccount ? (
                <button
                  type="button"
                  className="text-start hover:underline focus-visible:underline focus-visible:outline-none"
                  onClick={() => onOpenAccount(l.accountId ?? '')}
                >
                  {l.code && (
                    <span className="num me-2 font-mono text-xs text-muted-foreground">
                      {l.code}
                    </span>
                  )}
                  {t(l.label)}
                </button>
              ) : (
                <>
                  {l.code && (
                    <span className="num me-2 font-mono text-xs text-muted-foreground">
                      {l.code}
                    </span>
                  )}
                  <span className={cn(!l.accountId && 'italic')}>{t(l.label)}</span>
                </>
              )}
            </td>
            <td className="w-44 py-1.5 text-end">
              <Money value={l.amount} currency={false} accounting tone={trust ? 'trust' : 'auto'} />
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t-2 border-foreground/70 font-semibold">
          <th scope="row" className="py-2 text-start">
            {total.label}
          </th>
          <td className="py-2 text-end">
            <Money
              value={total.amount}
              currency={false}
              accounting
              tone={trust ? 'trust' : 'auto'}
            />
          </td>
        </tr>
      </tfoot>
    </table>
  )
}
