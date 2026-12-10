import type { ClientsRepository } from './clients-repository'
import { createMockClientsRepository } from './mock-clients-repository'

/** Swap point: replace with an HTTP implementation when the backend exists. */
export const clientsRepository: ClientsRepository = createMockClientsRepository()

export type { ClientsRepository }
