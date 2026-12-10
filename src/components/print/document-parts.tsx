import type * as React from 'react'
import { type Fils } from '@/lib/money'
import { amountInWords } from '@/lib/amount-in-words'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import type { FirmSettings } from '@/types'
import { getLang, t, useLang } from '@/lib/i18n'

/**
 * Building blocks for A4 document templates (quote, tax invoice, vouchers).
 * Plain black-on-white typography so the browser's "Save as PDF" looks like
 * the printed page. Firm data comes in as props (components never import features).
 */

export function DocHeader({
  firm,
  title,
  titleEn,
  meta,
  badge,
}: {
  firm: FirmSettings
  title: string
  titleEn?: string
  /** [label, value] pairs shown under the title (number, date…). */
  meta: [string, React.ReactNode][]
  /** e.g. "ملغاة" watermark-style badge. */
  badge?: React.ReactNode
}) {
  const lang = useLang()
  const english = lang === 'en'
  return (
    <header className="mb-6 border-b-2 border-[#b8902f] pb-4">
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-3">
          <img src={firm.logoUrl} alt="" className="size-20 shrink-0 rounded-full object-contain" />
          <div className="space-y-0.5">
            <p className="text-[13pt] font-bold">{english ? firm.nameEn : firm.nameAr}</p>
            <p
              lang={english ? 'ar' : 'en'}
              dir={english ? 'rtl' : 'ltr'}
              className="text-start text-[8.5pt] font-semibold tracking-wide text-neutral-700"
            >
              {english ? firm.nameAr : firm.nameEn}
            </p>
            <p className="text-[8pt] text-neutral-600">
              {english ? firm.addressEn || firm.addressAr : firm.addressAr}
            </p>
            <p className="text-[8pt] text-neutral-600">
              <span dir="ltr">{firm.phone}</span> · <span dir="ltr">{firm.email}</span>
            </p>
            <p className="text-[8pt] text-neutral-600">
              {t('رخصة مهنية', 'Professional licence')} {firm.licenseNo}{' '}
              {t('· الرقم الضريبي (TRN)', '· TRN')}{' '}
              <span className="num font-semibold">{firm.trn}</span>
            </p>
          </div>
        </div>
        <div className="shrink-0 text-end">
          <p className="text-[18pt] leading-tight font-bold">{title}</p>
          {titleEn && !english && (
            <p
              dir="ltr"
              className="text-end text-[10pt] font-semibold tracking-widest text-neutral-600 uppercase"
            >
              {titleEn}
            </p>
          )}
          {badge}
        </div>
      </div>
      <dl className="mt-4 flex flex-wrap justify-between gap-x-6 gap-y-1 text-[9.5pt]">
        {meta.map(([label, value]) => (
          <div key={label} className="flex gap-1.5 whitespace-nowrap">
            <dt className="text-neutral-600">{label}:</dt>
            <dd className="num font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </header>
  )
}

export function DocParty({
  label,
  lines,
}: {
  label: string
  lines: (React.ReactNode | null | undefined | false)[]
}) {
  const shown = lines.filter(Boolean)
  return (
    <section className="print-avoid-break rounded border border-neutral-300 p-3 text-[10pt]">
      <p className="mb-1 text-[8.5pt] font-semibold text-neutral-500">{label}</p>
      {shown.map((l, i) => (
        <p key={i} className={cn(i === 0 && 'text-[11pt] font-bold')}>
          {l}
        </p>
      ))}
    </section>
  )
}

/** Money cell formatted with the user's digit preference. */
export function DocMoney({ value, className }: { value: Fils; className?: string }) {
  const f = useFormat()
  return <span className={cn('num whitespace-nowrap', className)}>{f.money(value)}</span>
}

export function DocTotals({
  rows,
  total,
  totalLabel = t('الإجمالي', 'Total'),
}: {
  rows: [string, Fils][]
  total: Fils
  totalLabel?: string
}) {
  return (
    <div className="print-avoid-break ms-auto w-full max-w-[85mm] text-[10pt]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between border-b border-neutral-200 py-1">
          <span className="text-neutral-600">{label}</span>
          <DocMoney value={value} />
        </div>
      ))}
      <div className="mt-1 flex justify-between rounded bg-neutral-100 px-2 py-1.5 text-[11.5pt] font-bold">
        <span>{totalLabel}</span>
        <DocMoney value={total} />
      </div>
    </div>
  )
}

export function DocAmountInWords({ amount, bare }: { amount: Fils; bare?: boolean }) {
  const words = amountInWords(amount, getLang())
  if (bare) return <span>{words}</span>
  return (
    <p className="print-avoid-break mt-3 rounded border border-dashed border-neutral-300 px-3 py-2 text-[9.5pt]">
      <span className="font-semibold">{t('المبلغ كتابةً:', 'Amount in words:')} </span>
      {words}
    </p>
  )
}

export function DocNotes({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="print-avoid-break mt-5 text-[9.5pt]">
      <p className="mb-1 font-semibold">{title}</p>
      <div className="whitespace-pre-line text-neutral-700">{children}</div>
    </section>
  )
}

export function DocSignatures({ labels }: { labels: string[] }) {
  return (
    <footer
      className="print-avoid-break mt-12 grid gap-8 text-center text-[9.5pt]"
      style={{ gridTemplateColumns: `repeat(${labels.length}, 1fr)` }}
    >
      {labels.map((l) => (
        <div key={l}>
          <div className="mb-1 h-12 border-b border-neutral-400" />
          <p className="text-neutral-600">{l}</p>
        </div>
      ))}
    </footer>
  )
}

/** Big rotated stamp for cancelled / draft documents. */
export function DocStamp({
  children,
  tone = 'red',
}: {
  children: React.ReactNode
  tone?: 'red' | 'gray'
}) {
  return (
    <p
      className={cn(
        'mt-2 inline-block -rotate-6 rounded border-2 px-3 py-0.5 text-[12pt] font-bold',
        tone === 'red' ? 'border-red-600 text-red-600' : 'border-neutral-500 text-neutral-500',
      )}
    >
      {children}
    </p>
  )
}

/** Simple bordered table for document lines. */
export function DocTable({
  head,
  rows,
  className,
}: {
  head: { label: string; className?: string }[]
  rows: React.ReactNode[][]
  className?: string
}) {
  return (
    <table className={cn('mb-4 w-full border-collapse text-[10pt]', className)}>
      <thead>
        <tr className="bg-neutral-100">
          {head.map((h) => (
            <th
              key={h.label}
              className={cn(
                'border border-neutral-300 px-2 py-1.5 text-start font-semibold',
                h.className,
              )}
            >
              {h.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="print-avoid-break">
            {r.map((cell, j) => (
              <td
                key={j}
                className={cn(
                  'border border-neutral-300 px-2 py-1.5 align-top',
                  head[j]?.className,
                )}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
