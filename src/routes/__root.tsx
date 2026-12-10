import { lazy, Suspense } from 'react'
import {
  createRootRouteWithContext,
  Outlet,
  redirect,
  useRouterState,
} from '@tanstack/react-router'
import { AppShell } from '@/app/layout/app-shell'
import type { RouterContext } from '@/app/router'
import { authKeys, sessionQueryOptions } from '@/features/auth'

const Devtools = import.meta.env.DEV
  ? lazy(() => import('@/app/devtools').then((m) => ({ default: m.Devtools })))
  : () => null

/** Screens reachable without signing in (shown without the app shell). */
const PUBLIC_PATHS = new Set(['/login'])

export const Route = createRootRouteWithContext<RouterContext>()({
  // Route guard: every other screen needs a live session. This only decides what to
  // show — the backend still checks the session on every request.
  beforeLoad: async ({ context, location }) => {
    if (PUBLIC_PATHS.has(location.pathname)) return
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions())
    if (!session || session.expiresAt <= new Date().toISOString()) {
      context.queryClient.removeQueries({ queryKey: authKeys.session })
      throw redirect({
        to: '/login',
        search: location.href === '/' ? {} : { redirect: location.href },
        replace: true,
      })
    }
  },
  component: RootLayout,
})

function RootLayout() {
  const isPublic = useRouterState({ select: (s) => PUBLIC_PATHS.has(s.location.pathname) })
  const devtools = (
    <Suspense fallback={null}>
      <Devtools />
    </Suspense>
  )
  if (isPublic)
    return (
      <>
        <Outlet />
        {devtools}
      </>
    )
  return (
    <AppShell>
      <Outlet />
      {devtools}
    </AppShell>
  )
}
