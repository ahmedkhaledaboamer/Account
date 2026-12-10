/** Ranking for the global search (pure; Arabic-aware via normalizeArabic). */
import { normalizeArabic } from '@/lib/format'
import type { SearchDoc, SearchGroup } from './types'

export interface ResultGroup {
  group: SearchGroup
  items: SearchDoc[]
}

/**
 * 0 = no match. Every word of the query must appear somewhere in the document;
 * then a title that starts with the query ranks 3, a title word that starts with the
 * first query word ranks 2, anything else 1.
 */
export function scoreDoc(doc: SearchDoc, query: string): number {
  const q = normalizeArabic(query)
  if (!q) return 0
  const title = normalizeArabic(doc.title)
  const haystack = `${title} ${normalizeArabic([doc.subtitle ?? '', ...(doc.keywords ?? [])].join(' '))}`
  const words = q.split(' ')
  if (!words.every((w) => haystack.includes(w))) return 0
  if (title.startsWith(q)) return 3
  const first = words[0] ?? q
  if (title.split(/[\s\-—·/]+/).some((w) => w.startsWith(first))) return 2
  return 1
}

/** Matching documents, best first, grouped in `order` (at most `perGroup` per group). */
export function searchDocs(
  docs: readonly SearchDoc[],
  query: string,
  { order, perGroup = 5 }: { order: readonly SearchGroup[]; perGroup?: number },
): ResultGroup[] {
  const scored = docs
    .map((doc) => ({ doc, score: scoreDoc(doc, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title))
  return order
    .map((group) => ({
      group,
      items: scored
        .filter((r) => r.doc.group === group)
        .slice(0, perGroup)
        .map((r) => r.doc),
    }))
    .filter((g) => g.items.length > 0)
}
