/** Public API of the auth feature (sign-in, session, the user's own profile). */
export { ProfilePage, type ProfilePageProps } from './components/profile-page'
export { SignInPage, type SignInBrand, type SignInPageProps } from './components/sign-in-page'
export { UserAvatar } from './components/user-avatar'
export {
  authKeys,
  sessionQueryOptions,
  useCurrentUser,
  useSession,
  useSignOut,
} from './hooks/use-auth'
export * from './types'
