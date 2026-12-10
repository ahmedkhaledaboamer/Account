import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { t } from '@/lib/i18n'
import { authRepository } from '../api'
import type { ChangePasswordInput, ProfileInput, Session, SignInInput } from '../types'

export const authKeys = {
  session: ['auth', 'session'] as const,
}

/** The session query (the route guard reads it through the router's query client). */
export const sessionQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.session,
    queryFn: () => authRepository.getSession(),
    staleTime: Infinity,
  })

export function useSession() {
  return useQuery(sessionQueryOptions())
}

/** The signed-in user (undefined while loading or when signed out). */
export function useCurrentUser() {
  return useSession().data?.user
}

/** Mock backend only: the demo account offered on the sign-in page. */
export const demoCredentials = authRepository.demoCredentials

export function useSignIn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: SignInInput) => authRepository.signIn(input),
    onSuccess: (session) => qc.setQueryData(authKeys.session, session),
    meta: { suppressErrorToast: true },
  })
}

/**
 * Ends the session and drops every other cached query, so the next user starts clean.
 * (Removed queries don't refetch; the caller then leaves for the sign-in page.)
 */
export function useSignOut() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => authRepository.signOut(),
    onSuccess: () => {
      qc.setQueryData(authKeys.session, null)
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== authKeys.session[0] })
    },
  })
}

export function useUpdateProfile() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: ProfileInput) => authRepository.updateProfile(input),
    onSuccess: (user) =>
      qc.setQueryData<Session | null>(authKeys.session, (s) => (s ? { ...s, user } : s)),
    meta: { successMessage: t('تم حفظ الملف الشخصي', 'Profile saved'), suppressErrorToast: true },
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => authRepository.changePassword(input),
    meta: {
      successMessage: t('تم تغيير كلمة المرور', 'Password changed'),
      suppressErrorToast: true,
    },
  })
}
