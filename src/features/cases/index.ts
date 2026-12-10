/** Public API of the cases (matters) feature. */
export { CaseFormDialog, type CaseDialogState } from './components/case-form-dialog'
export { CaseProfile, type CaseProfileProps } from './components/case-profile'
export { CaseSelect, CaseSelectField, type CaseSelectProps } from './components/case-select'
export { CasesList, type CasesListProps } from './components/cases-list'
export {
  caseKeys,
  caseQueryOptions,
  casesQueryOptions,
  useCase,
  useCases,
  useCasesIndex,
  useCreateCase,
  useUpdateCase,
} from './hooks/use-cases'
export * from './types'
