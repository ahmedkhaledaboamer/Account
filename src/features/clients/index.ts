/** Public API of the clients feature. */
export { ClientProfile, type ClientProfileProps } from './components/client-profile'
export { ClientFormDialog, type ClientDialogState } from './components/client-form-dialog'
export { ClientSelect, ClientSelectField, type ClientSelectProps } from './components/client-select'
export { ClientsList, type ClientsListProps } from './components/clients-list'
export {
  clientKeys,
  clientQueryOptions,
  clientsQueryOptions,
  useClient,
  useClients,
  useClientsIndex,
  useCreateClient,
  useSetClientActive,
  useUpdateClient,
} from './hooks/use-clients'
export * from './types'
