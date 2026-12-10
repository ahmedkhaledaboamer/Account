import { z } from 'zod'
import { isISODate } from '@/lib/dates'

/** Optional ISO date in a report URL (invalid values are dropped). */
export const isoDateParam = z.string().refine(isISODate).optional().catch(undefined)

export const rangeSearchSchema = z.object({ from: isoDateParam, to: isoDateParam })
