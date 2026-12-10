import { PrinterIcon } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { t } from '@/lib/i18n'

/** Opens the browser print dialog (users choose "Save as PDF" for a PDF). */
export function PrintButton({
  children = t('طباعة / PDF', 'Print / PDF'),
  ...props
}: Omit<ButtonProps, 'onClick'>) {
  return (
    <Button variant="outline" onClick={() => window.print()} {...props}>
      <PrinterIcon />
      {children}
    </Button>
  )
}
