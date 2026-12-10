import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ProfilePage } from '@/features/auth'

export const Route = createFileRoute('/profile')({
  component: ProfileRoute,
})

function ProfileRoute() {
  const navigate = useNavigate()
  return <ProfilePage onSignedOut={() => void navigate({ to: '/login', replace: true })} />
}
