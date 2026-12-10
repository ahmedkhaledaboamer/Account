import { AlertCircleIcon } from 'lucide-react'
import { getErrorIssues } from '@/lib/errors'
import { cn } from '@/lib/utils'

/** Server/domain validation errors shown inside a form (not as a toast). */
export function FormAlert({ error, className }: { error: unknown; className?: string }) {
  if (!error) return null
  const issues = getErrorIssues(error)
  return (
    <div
      role="alert"
      className={cn(
        'flex gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive',
        className,
      )}
    >
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {issues.length === 1 ? (
        <p>{issues[0]}</p>
      ) : (
        <ul className="list-disc space-y-1 ps-4">
          {issues.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
