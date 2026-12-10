import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { BRAND } from '@/app/brand'
import { LanguageToggle, ThemeToggle } from '@/app/layout/preference-controls'
import { SignInPage, sessionQueryOptions } from '@/features/auth'
import { t } from '@/lib/i18n'
import { isSafeRedirect } from '@/lib/safe-redirect'

/** Only a path inside the app (never another site), so no open redirect. */
const redirectParam = z
  .string()
  .refine((v) => isSafeRedirect(v) && !v.startsWith('/login'))
  .optional()
  .catch(undefined)

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ redirect: redirectParam }),
  // Already signed in: go straight to where the user was heading.
  beforeLoad: async ({ context, search }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions())
    if (session) throw redirect({ href: search.redirect ?? '/', replace: true })
  },
  component: LoginRoute,
})

function LoginRoute() {
  const { redirect: target } = Route.useSearch()
  const navigate = useNavigate()
  return (
    <SignInPage
      brand={{
        logoUrl: BRAND.logoUrl,
        name: t(BRAND.shortName),
        tagline: t(BRAND.tagline),
        image: { url: BRAND.loginImage.url, caption: t(BRAND.loginImage.caption) },
      }}
      toolbar={
        <>
          <LanguageToggle />
          <ThemeToggle />
        </>
      }
      onSignedIn={() => void navigate({ href: target ?? '/', replace: true })}
    />
  )
}
