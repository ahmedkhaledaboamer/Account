const BASE = 'http://app.invalid'

/**
 * True for a path inside this app, such as "/invoices?status=draft". Rejects anything the
 * URL parser would send to another origin: full URLs, "//host", "/\host", and "//" hidden
 * behind tabs or newlines (which browsers strip).
 */
export function isSafeRedirect(path: string): boolean {
  if (!path.startsWith('/')) return false
  try {
    return new URL(path, BASE).origin === BASE
  } catch {
    return false
  }
}
