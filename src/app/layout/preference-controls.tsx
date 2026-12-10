import { GlobeIcon, MonitorIcon, MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { usePreferences, type ThemePreference } from '@/lib/preferences'
import { useResolvedTheme } from '@/lib/theme'
import { L, t, useLang } from '@/lib/i18n'

export function ThemeToggle() {
  const theme = usePreferences((s) => s.theme)
  const setTheme = usePreferences((s) => s.setTheme)
  const resolved = useResolvedTheme()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('المظهر', 'Appearance')}>
          {resolved === 'dark' ? <MoonIcon /> : <SunIcon />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>{t('المظهر', 'Appearance')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemePreference)}>
          <DropdownMenuRadioItem value="light">
            <SunIcon /> {t('فاتح', 'Light')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <MoonIcon /> {t('داكن', 'Dark')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <MonitorIcon /> {t('حسب النظام', 'System')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Each language's name in its own script, for the switcher. */
const LANGUAGE_NAMES = L('العربية', 'English')

/** Switch the whole UI between Arabic (RTL) and English (LTR). */
export function LanguageToggle() {
  const lang = useLang()
  const toggle = usePreferences((s) => s.toggleLanguage)
  const label = t('التبديل إلى الإنجليزية', 'Switch to Arabic')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggle}
          aria-label={label}
          className="gap-1.5 px-2"
        >
          <GlobeIcon />
          <span
            lang={lang === 'ar' ? 'en' : 'ar'}
            dir={lang === 'ar' ? 'ltr' : 'rtl'}
            className="text-xs font-semibold"
          >
            {lang === 'ar' ? LANGUAGE_NAMES.en : LANGUAGE_NAMES.ar}
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
