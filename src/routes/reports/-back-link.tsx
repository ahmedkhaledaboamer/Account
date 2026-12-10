import { Link } from '@tanstack/react-router'
import { ArrowRightIcon } from 'lucide-react'
import { t } from '@/lib/i18n'

export function BackToReports() {
  return (
    <Link
      to="/reports"
      className="no-print mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
    >
      <ArrowRightIcon className="size-4 ltr:rotate-180" />
      {t('التقارير', 'Reports')}
    </Link>
  )
}
