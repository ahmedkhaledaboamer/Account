import type { ReactNode } from 'react'
import { CheckCircle2Icon, DownloadIcon, PrinterIcon, TriangleAlertIcon } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { ReportPrintHeader } from '@/components/print'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useFirmSettings } from '@/features/settings'
import { t } from '@/lib/i18n'

interface ReportLayoutProps {
  title: string
  /** Period / as-of line (screen subtitle + printed header). */
  period: ReactNode
  /** Filter controls (hidden when printing). */
  filters: ReactNode
  onExportCsv?: () => void
  /** Status badge next to the title (e.g. balanced). */
  status?: ReactNode
  children: ReactNode
}

export function ReportLayout({
  title,
  period,
  filters,
  onExportCsv,
  status,
  children,
}: ReportLayoutProps) {
  const firm = useFirmSettings().data
  return (
    <>
      <div className="no-print">
        <PageHeader
          documentTitle={title}
          title={
            <span className="flex flex-wrap items-center gap-3">
              {title}
              {status}
            </span>
          }
          description={<span className="num">{period}</span>}
          actions={
            <>
              {onExportCsv && (
                <Button variant="outline" onClick={onExportCsv}>
                  <DownloadIcon />
                  {t('تصدير CSV', 'Export CSV')}
                </Button>
              )}
              <Button variant="outline" onClick={() => window.print()}>
                <PrinterIcon />
                {t('طباعة / PDF', 'Print / PDF')}
              </Button>
            </>
          }
        />
        <Card className="mb-4">
          <CardContent>{filters}</CardContent>
        </Card>
      </div>
      {firm && <ReportPrintHeader firm={firm} title={title} subtitle={period} />}
      {children}
    </>
  )
}

/** "متوازن" / "غير متوازن" badge used by statements that must tie out. */
export function BalancedBadge({
  ok,
  okLabel = t('متوازن', 'Balanced'),
  badLabel = t('غير متوازن', 'Not balanced'),
}: {
  ok: boolean
  okLabel?: string
  badLabel?: string
}) {
  return ok ? (
    <Badge variant="success" className="gap-1">
      <CheckCircle2Icon className="size-3.5" />
      {okLabel}
    </Badge>
  ) : (
    <Badge variant="destructive" className="gap-1">
      <TriangleAlertIcon className="size-3.5" />
      {badLabel}
    </Badge>
  )
}
