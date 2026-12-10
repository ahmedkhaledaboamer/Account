import type { ReactNode } from 'react'
import type { FirmSettings } from '@/types'
import { t, useLang } from '@/lib/i18n'

interface ReportPrintHeaderProps {
  firm: Pick<FirmSettings, 'nameAr' | 'nameEn' | 'trn' | 'logoUrl'>
  title: string
  /** Period / "as of" line. */
  subtitle?: ReactNode
}

/** Letterhead shown only when a report screen is printed (the app chrome is hidden). */
export function ReportPrintHeader({ firm, title, subtitle }: ReportPrintHeaderProps) {
  const english = useLang() === 'en'
  return (
    <header className="mb-4 hidden border-b-2 border-[#b8902f] pb-3 text-black print:block">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src={firm.logoUrl} alt="" className="size-14 rounded-full object-contain" />
          <div>
            <p className="text-[12pt] font-bold">{english ? firm.nameEn : firm.nameAr}</p>
            <p lang={english ? 'ar' : 'en'} className="text-[8pt] tracking-wide">
              {english ? firm.nameAr : firm.nameEn}
            </p>
            <p className="num text-[8pt]">
              {t('الرقم الضريبي (TRN)', 'TRN')} {firm.trn}
            </p>
          </div>
        </div>
        <div className="text-end">
          <p className="text-[15pt] font-bold">{title}</p>
          {subtitle && <p className="num text-[9pt]">{subtitle}</p>}
          <p className="text-[8pt] text-neutral-600">
            {t('المبالغ بالدرهم الإماراتي', 'Amounts in UAE dirhams')}
          </p>
        </div>
      </div>
    </header>
  )
}
