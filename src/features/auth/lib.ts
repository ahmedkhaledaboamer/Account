/** Pure helpers for the account screens (no React). */

/** Up to two initials for an avatar: first letters of the first and last words. */
export function initialsOf(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /\p{L}/u.test(w))
    // Arabic: "عبد" and the definite article "ال" make poor initials on their own.
    .map((w) => w.replace(/^ال(?=\p{L}{2,})/u, ''))
  if (words.length === 0) return '?'
  const first = Array.from(words[0] ?? '')[0] ?? ''
  const last = words.length > 1 ? (Array.from(words.at(-1) ?? '')[0] ?? '') : ''
  return (first + last).toUpperCase()
}

export type PasswordStrength = 0 | 1 | 2 | 3 | 4

/**
 * Rough strength score for the meter under a new password: length plus variety
 * (lower, upper, digit, symbol). 0 = empty, 4 = strong. Advisory only.
 */
export function passwordStrength(password: string): PasswordStrength {
  if (!password) return 0
  const variety = [/\p{Ll}/u, /\p{Lu}/u, /\p{N}/u, /[^\p{L}\p{N}]/u].filter((r) =>
    r.test(password),
  ).length
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (variety >= 2) score++
  if (variety >= 3) score++
  return Math.max(1, Math.min(4, score)) as PasswordStrength
}
