import { dirOf, otherName } from '@/lib/i18n'

/**
 * Inline span with the entity's name in the other language, marked with its own
 * `lang`/`dir` so it renders and reads correctly. Wrap it in a block for layout.
 */
export function SecondaryName({
  entity,
  className,
}: {
  entity: { name: string; nameEn?: string | null }
  className?: string
}) {
  const other = otherName(entity)
  if (!other) return null
  return (
    <span lang={other.lang} dir={dirOf(other.lang)} className={className}>
      {other.text}
    </span>
  )
}
