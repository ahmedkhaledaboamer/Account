import { useState, type ReactNode } from 'react'
import {
  CalendarIcon,
  ClockIcon,
  LogInIcon,
  LogOutIcon,
  MailIcon,
  MonitorIcon,
  MoonIcon,
  PhoneIcon,
  SunIcon,
  type LucideIcon,
} from 'lucide-react'
import { PageHeader, SecondaryName, SegmentedControl } from '@/components/common'
import { FormAlert, useAppForm } from '@/components/form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { displayName, getLang, L, t, type LocalizedText } from '@/lib/i18n'
import { usePreferences, type ThemePreference } from '@/lib/preferences'
import { useFormat } from '@/lib/use-format'
import { cn } from '@/lib/utils'
import { useChangePassword, useSession, useSignOut, useUpdateProfile } from '../hooks/use-auth'
import { passwordStrength } from '../lib'
import {
  passwordSchema,
  profileSchema,
  type PasswordFormValues,
  type ProfileFormValues,
} from '../schemas/auth-schema'
import { ROLE_LABELS, type User } from '../types'
import { UserAvatar } from './user-avatar'

export interface ProfilePageProps {
  /** Called after signing out (the route shows the sign-in page). */
  onSignedOut: () => void
}

export function ProfilePage({ onSignedOut }: ProfilePageProps) {
  const session = useSession().data
  return (
    <>
      <PageHeader
        title={t('ملفي الشخصي', 'My profile')}
        description={t(
          'بياناتك وكلمة المرور وتفضيلات العرض.',
          'Your details, password and display preferences.',
        )}
      />
      {!session ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" aria-hidden>
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <ProfileSummary
            user={session.user}
            expiresAt={session.expiresAt}
            onSignedOut={onSignedOut}
          />
          <div className="space-y-6">
            <ProfileForm key={session.user.id} user={session.user} />
            <PasswordForm user={session.user} />
            <PreferencesCard />
          </div>
        </div>
      )}
    </>
  )
}

function ProfileSummary({
  user,
  expiresAt,
  onSignedOut,
}: {
  user: User
  expiresAt: string
  onSignedOut: () => void
}) {
  const f = useFormat()
  const signOut = useSignOut()
  return (
    <Card className="gap-0 overflow-hidden py-0 lg:sticky lg:top-20">
      <div
        aria-hidden
        className="relative h-24 overflow-hidden bg-gradient-to-br from-hero-from to-hero-to"
      >
        <div className="absolute -end-10 -top-16 size-48 rounded-full bg-sidebar-primary/15 blur-2xl" />
      </div>
      <div className="relative -mt-10 flex flex-col items-center px-6 pb-6 text-center">
        <UserAvatar
          user={user}
          className="size-20 from-sidebar-primary to-amber-600 text-2xl text-sidebar-primary-foreground ring-4 ring-card"
        />
        <h2 className="mt-3 text-lg font-semibold">{displayName(user)}</h2>
        <p className="text-sm text-muted-foreground empty:hidden">
          <SecondaryName entity={user} />
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Badge variant="secondary">{t(ROLE_LABELS[user.role])}</Badge>
          {user.jobTitle && <Badge variant="outline">{user.jobTitle}</Badge>}
        </div>
      </div>
      <dl className="space-y-3 border-t px-6 py-5 text-sm">
        <InfoRow icon={MailIcon} label={t('البريد الإلكتروني', 'Email')}>
          <span dir="ltr">{user.email}</span>
        </InfoRow>
        {user.phone && (
          <InfoRow icon={PhoneIcon} label={t('الهاتف', 'Phone')}>
            <span dir="ltr">{user.phone}</span>
          </InfoRow>
        )}
        <InfoRow icon={CalendarIcon} label={t('عضو منذ', 'Member since')}>
          {f.date(user.createdAt.slice(0, 10))}
        </InfoRow>
        {user.lastLoginAt && (
          <InfoRow icon={LogInIcon} label={t('آخر دخول', 'Last sign-in')}>
            {f.dateTime(user.lastLoginAt)}
          </InfoRow>
        )}
        <InfoRow icon={ClockIcon} label={t('تنتهي الجلسة', 'Session ends')}>
          {f.dateTime(expiresAt)}
        </InfoRow>
      </dl>
      <div className="border-t p-4">
        <Button
          variant="outline"
          className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate(undefined, { onSuccess: onSignedOut })}
        >
          <LogOutIcon />
          {t('تسجيل الخروج', 'Sign out')}
        </Button>
      </div>
    </Card>
  )
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="truncate">{children}</dd>
      </div>
    </div>
  )
}

function ProfileForm({ user }: { user: User }) {
  const update = useUpdateProfile()
  const [serverError, setServerError] = useState<unknown>(null)
  const defaultValues: ProfileFormValues = {
    name: user.name,
    nameEn: user.nameEn ?? '',
    email: user.email,
    phone: user.phone ?? '',
    jobTitle: user.jobTitle ?? '',
  }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: profileSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        await update.mutateAsync(profileSchema.parse(value))
      } catch (error) {
        setServerError(error)
      }
    },
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('البيانات الشخصية', 'Personal details')}</CardTitle>
        <CardDescription>
          {t(
            'الاسم الذي يظهر في النظام وبريد تسجيل الدخول.',
            'The name shown in the app and your sign-in email.',
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Form className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <form.AppField
                name="name"
                children={(f) => (
                  <f.TextField
                    label={t('الاسم بالعربية', 'Name in Arabic')}
                    required={getLang() === 'ar'}
                    autoComplete="name"
                    rtl
                  />
                )}
              />
              <form.AppField
                name="nameEn"
                children={(f) => (
                  <f.TextField
                    label={t('الاسم بالإنجليزية', 'Name in English')}
                    required={getLang() === 'en'}
                    ltr
                  />
                )}
              />
              <form.AppField
                name="email"
                children={(f) => (
                  <f.TextField
                    label={t('البريد الإلكتروني', 'Email')}
                    description={t('تستخدمه لتسجيل الدخول.', 'You sign in with it.')}
                    type="email"
                    autoComplete="email"
                    required
                    ltr
                  />
                )}
              />
              <form.AppField
                name="phone"
                children={(f) => (
                  <f.TextField
                    label={t('الهاتف', 'Phone')}
                    type="tel"
                    autoComplete="tel"
                    placeholder="+971 5x xxx xxxx"
                    ltr
                  />
                )}
              />
              <form.AppField
                name="jobTitle"
                children={(f) => (
                  <f.TextField
                    label={t('المسمى الوظيفي', 'Job title')}
                    placeholder={t('مثال: محاسب أول', 'e.g. Senior accountant')}
                    className="sm:col-span-2"
                  />
                )}
              />
            </div>
            <FormAlert error={serverError} />
            <div className="flex justify-end">
              <form.SubmitButton>{t('حفظ التغييرات', 'Save changes')}</form.SubmitButton>
            </div>
          </form.Form>
        </form.AppForm>
      </CardContent>
    </Card>
  )
}

function PasswordForm({ user }: { user: User }) {
  const change = useChangePassword()
  const [serverError, setServerError] = useState<unknown>(null)
  const defaultValues: PasswordFormValues = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: passwordSchema },
    onSubmit: async ({ value, formApi }) => {
      setServerError(null)
      const v = passwordSchema.parse(value)
      try {
        await change.mutateAsync({
          currentPassword: v.currentPassword,
          newPassword: v.newPassword,
        })
        formApi.reset()
      } catch (error) {
        setServerError(error)
      }
    },
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('كلمة المرور', 'Password')}</CardTitle>
        <CardDescription>
          {t(
            '8 أحرف على الأقل، تجمع بين الحروف والأرقام.',
            'At least 8 characters, mixing letters and numbers.',
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Form className="space-y-5">
            {/* Lets password managers file the new password under the right account. */}
            <input
              type="email"
              name="username"
              autoComplete="username"
              value={user.email}
              readOnly
              hidden
            />
            <form.AppField
              name="currentPassword"
              children={(f) => (
                <f.PasswordField
                  label={t('كلمة المرور الحالية', 'Current password')}
                  autoComplete="current-password"
                  required
                  className="sm:max-w-[calc(50%-0.5rem)]"
                />
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <form.AppField
                  name="newPassword"
                  children={(f) => (
                    <f.PasswordField
                      label={t('كلمة المرور الجديدة', 'New password')}
                      autoComplete="new-password"
                      required
                    />
                  )}
                />
                <form.Subscribe selector={(s) => s.values.newPassword}>
                  {(password) => <StrengthMeter password={password} />}
                </form.Subscribe>
              </div>
              <form.AppField
                name="confirmPassword"
                children={(f) => (
                  <f.PasswordField
                    label={t('تأكيد كلمة المرور', 'Confirm new password')}
                    autoComplete="new-password"
                    required
                  />
                )}
              />
            </div>
            <FormAlert error={serverError} />
            <div className="flex justify-end">
              <form.SubmitButton pendingLabel={t('جارٍ التغيير…', 'Changing…')}>
                {t('تغيير كلمة المرور', 'Change password')}
              </form.SubmitButton>
            </div>
          </form.Form>
        </form.AppForm>
      </CardContent>
    </Card>
  )
}

const STRENGTH: { label: LocalizedText; fill: string }[] = [
  { label: L('', ''), fill: '' },
  { label: L('ضعيفة', 'Weak'), fill: 'bg-destructive' },
  { label: L('مقبولة', 'Fair'), fill: 'bg-warning' },
  { label: L('جيدة', 'Good'), fill: 'bg-chart-1' },
  { label: L('قوية', 'Strong'), fill: 'bg-success' },
]

/** Four-step bar with a word: advisory only (the schema decides what is accepted). */
function StrengthMeter({ password }: { password: string }) {
  const score = passwordStrength(password)
  const step = STRENGTH[score] ?? STRENGTH[0]
  return (
    <div className="flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={cn('h-1.5 flex-1 rounded-full bg-muted', i <= score && step?.fill)}
          />
        ))}
      </div>
      <span className="w-14 text-end text-xs text-muted-foreground">
        {score > 0 && step && (
          <>
            <span className="sr-only">{t('قوة كلمة المرور:', 'Password strength:')} </span>
            {t(step.label)}
          </>
        )}
      </span>
    </div>
  )
}

/** Each language's name in its own script. */
const LANGUAGE_NAMES = L('العربية', 'English')

function PreferencesCard() {
  const language = usePreferences((s) => s.language)
  const setLanguage = usePreferences((s) => s.setLanguage)
  const theme = usePreferences((s) => s.theme)
  const setTheme = usePreferences((s) => s.setTheme)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('التفضيلات', 'Preferences')}</CardTitle>
        <CardDescription>{t('تُحفظ على هذا الجهاز.', 'Saved on this device.')}</CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        <PreferenceRow
          label={t('لغة الواجهة', 'Interface language')}
          description={t('البيانات المدخلة تبقى كما كُتبت.', 'Data you entered stays as written.')}
        >
          <SegmentedControl
            label={t('لغة الواجهة', 'Interface language')}
            value={language}
            onChange={setLanguage}
            options={[
              { value: 'ar', label: LANGUAGE_NAMES.ar, lang: 'ar' },
              { value: 'en', label: LANGUAGE_NAMES.en, lang: 'en' },
            ]}
          />
        </PreferenceRow>
        <PreferenceRow label={t('المظهر', 'Appearance')}>
          <SegmentedControl<ThemePreference>
            label={t('المظهر', 'Appearance')}
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: t('فاتح', 'Light'), icon: SunIcon },
              { value: 'dark', label: t('داكن', 'Dark'), icon: MoonIcon },
              { value: 'system', label: t('حسب الجهاز', 'System'), icon: MonitorIcon },
            ]}
          />
        </PreferenceRow>
      </CardContent>
    </Card>
  )
}

function PreferenceRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}
