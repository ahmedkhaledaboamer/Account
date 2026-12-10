import type { InvoicesRepository } from './invoices-repository'
import { createMockInvoicesRepository } from './mock-invoices-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const invoicesRepository: InvoicesRepository = createMockInvoicesRepository()

export type { InvoicesRepository }
