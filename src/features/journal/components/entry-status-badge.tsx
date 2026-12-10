import { StatusBadge } from '@/components/common'
import { displayStatus } from '@/domain/accounting'
import { ENTRY_STATUS_MAP, type JournalEntry } from '../types'

export function EntryStatusBadge({ entry }: { entry: JournalEntry }) {
  return <StatusBadge status={displayStatus(entry)} map={ENTRY_STATUS_MAP} />
}
