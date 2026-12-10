import { BarList } from '@/components/charts'
import { t } from '@/lib/i18n'
import { fils, sumBy, toDirhams, type Fils } from '@/lib/money'
import { useFormat } from '@/lib/use-format'
import type { StatementLine } from '../types'

const TOP = 6

/**
 * Ranked bars for a statement section's leaf accounts (largest first, the tail folded
 * into "Other"), with each one's share of the section total.
 */
export function SectionBars({
  title,
  lines,
  total,
  barClassName,
}: {
  title: string
  lines: readonly StatementLine[]
  total: Fils
  barClassName: string
}) {
  const f = useFormat()
  const leaves = lines.filter((l) => !l.isGroup && l.amount > 0).sort((a, b) => b.amount - a.amount)
  const rest = fils(sumBy(leaves.slice(TOP), (l) => l.amount))
  const share = (amount: Fils) => (total > 0 ? f.percent((amount / total) * 100) : '')
  const items = leaves.slice(0, TOP).map((l) => ({
    key: l.id,
    label: t(l.label),
    value: toDirhams(l.amount),
    figure: <span className="num">{f.money(l.amount)}</span>,
    note: share(l.amount),
  }))
  if (rest > 0)
    items.push({
      key: 'other',
      label: t('أخرى', 'Other'),
      value: toDirhams(rest),
      figure: <span className="num">{f.money(rest)}</span>,
      note: share(rest),
    })

  return (
    <section className="space-y-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('لا توجد حركة.', 'No activity.')}</p>
      ) : (
        <BarList label={title} items={items} barClassName={barClassName} />
      )}
    </section>
  )
}
