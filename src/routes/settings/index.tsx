import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { SETTINGS_TABS, SettingsView } from '@/features/settings'

export const Route = createFileRoute('/settings/')({
  validateSearch: z.object({ tab: z.enum(SETTINGS_TABS).optional().catch(undefined) }),
  component: SettingsPage,
})

function SettingsPage() {
  const { tab = 'firm' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <SettingsView
      tab={tab}
      onTabChange={(next) => void navigate({ search: { tab: next }, replace: true })}
    />
  )
}
