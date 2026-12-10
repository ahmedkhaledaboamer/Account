import { useState, type ReactNode } from 'react'
import {
  InfoIcon,
  MapPinIcon,
  ReceiptTextIcon,
  ScaleIcon,
  ShieldCheckIcon,
  type LucideIcon,
} from 'lucide-react'
import { FormAlert, useAppForm } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { L, t, type LocalizedText } from '@/lib/i18n'
import { useDocumentTitle } from '@/lib/use-document-title'
import { demoCredentials, useSignIn } from '../hooks/use-auth'
import { signInSchema, type SignInFormValues } from '../schemas/auth-schema'

export interface SignInBrand {
  logoUrl: string
  name: string
  tagline: string
  /** Photo behind the brand panel, with a short caption saying where it is. */
  image?: { url: string; caption: string }
}

export interface SignInPageProps {
  /** Static brand (the firm's settings need a session, so they can't be read yet). */
  brand: SignInBrand
  /** Called once signed in (the route sends the user back where they were going). */
  onSignedIn: () => void
  /** Language / theme switches for the corner. */
  toolbar?: ReactNode
}

const HIGHLIGHTS: { icon: LucideIcon; text: LocalizedText }[] = [
  {
    icon: ShieldCheckIcon,
    text: L(
      'أمانات الموكلين منفصلة دائمًا عن أموال المكتب',
      'Client trust money always kept apart from firm money',
    ),
  },
  {
    icon: ScaleIcon,
    text: L(
      'قيد مزدوج: كل مستند ينشئ قيدًا متوازنًا تلقائيًا',
      'Double entry: every document posts a balanced journal entry',
    ),
  },
  {
    icon: ReceiptTextIcon,
    text: L(
      'فواتير وسندات بضريبة القيمة المضافة جاهزة للطباعة',
      'VAT-ready invoices and vouchers, ready to print',
    ),
  },
]

export function SignInPage({ brand, onSignedIn, toolbar }: SignInPageProps) {
  useDocumentTitle(t('تسجيل الدخول', 'Sign in'))
  return (
    // Exactly one screen tall, so the page never scrolls. Only on very short screens does
    // the form column scroll on its own.
    <div className="grid h-dvh grid-rows-[minmax(0,1fr)] overflow-hidden bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <BrandPanel brand={brand} />
      <main className="flex min-w-0 flex-col overflow-y-auto">
        <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="flex items-center gap-3 lg:invisible">
            <img
              src={brand.logoUrl}
              alt=""
              className="size-9 rounded-full bg-white object-contain p-0.5 ring-1 ring-border"
            />
            <span className="leading-tight">
              <span className="block text-sm font-semibold">{brand.name}</span>
              <span className="block text-xs text-muted-foreground">{brand.tagline}</span>
            </span>
          </div>
          <div className="flex items-center gap-1">{toolbar}</div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
          <div className="w-full max-w-sm space-y-7">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight">
                {t('تسجيل الدخول', 'Sign in')}
              </h1>
              <p className="text-sm text-muted-foreground">
                {t(
                  'أهلًا بعودتك. أدخل بياناتك للمتابعة.',
                  'Welcome back. Enter your details to continue.',
                )}
              </p>
            </div>
            <SignInForm onSignedIn={onSignedIn} />
          </div>
        </div>

        <p className="shrink-0 px-6 pb-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {brand.name}
        </p>
      </main>
    </div>
  )
}

function BrandPanel({ brand }: { brand: SignInBrand }) {
  return (
    <aside className="relative isolate hidden flex-col overflow-hidden bg-gradient-to-br from-hero-from to-hero-to p-10 text-white lg:flex xl:p-12">
      {brand.image && (
        <>
          {/* A CSS background, so the hidden panel never downloads the photo on phones. */}
          <div
            aria-hidden
            className="absolute inset-0 -z-20 bg-cover bg-[position:47%_center]"
            style={{ backgroundImage: `url("${brand.image.url}")` }}
          />
          {/* Navy toward the bottom for the text, a lighter veil on top for the logo. */}
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-t from-hero-to from-30% via-hero-to/75 via-55% to-hero-to/15"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-b from-hero-to/70 to-transparent"
          />
        </>
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src={brand.logoUrl}
            alt=""
            className="size-12 rounded-full bg-white object-contain p-1 shadow-lg ring-2 ring-sidebar-primary/60"
          />
          <div className="leading-tight [text-shadow:0_1px_8px_rgb(0_0_0/0.35)]">
            <p className="font-semibold">{brand.name}</p>
            <p className="text-sm text-white/75">{brand.tagline}</p>
          </div>
        </div>
        {brand.image && (
          <p className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-xs text-white/90 ring-1 ring-white/15 backdrop-blur-sm">
            <MapPinIcon className="size-3.5 text-sidebar-primary" aria-hidden />
            {brand.image.caption}
          </p>
        )}
      </div>

      <div className="mt-auto max-w-md space-y-7">
        <div className="space-y-3">
          <p className="text-3xl leading-snug font-semibold xl:text-4xl">
            {t('حسابات مكتب المحاماة، في مكان واحد.', "Your law firm's books, in one place.")}
          </p>
          <p className="text-white/75">
            {t(
              'الأتعاب والأمانات والفواتير والتقارير — بقيود متوازنة وأمانات لا تختلط بأموال المكتب.',
              'Fees, trust, invoices and reports — with balanced books and trust money that never mixes with firm money.',
            )}
          </p>
        </div>
        {/* Dropped on short screens so the panel never needs to scroll. */}
        <ul className="space-y-3 [@media(max-height:680px)]:hidden">
          {HIGHLIGHTS.map((h) => (
            <li key={h.text.en} className="flex items-center gap-3 text-sm text-white/90">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15 backdrop-blur-sm">
                <h.icon className="size-4 text-sidebar-primary" aria-hidden />
              </span>
              {t(h.text)}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}

function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
  const demo = demoCredentials
  const signIn = useSignIn()
  const [serverError, setServerError] = useState<unknown>(null)
  const defaultValues: SignInFormValues = { email: '', password: '', remember: true }
  const form = useAppForm({
    defaultValues,
    validators: { onChange: signInSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      try {
        await signIn.mutateAsync(signInSchema.parse(value))
        onSignedIn()
      } catch (error) {
        setServerError(error)
      }
    },
  })

  return (
    <div className="space-y-6">
      <form.AppForm>
        <form.Form className="space-y-4">
          <FormAlert error={serverError} />
          <form.AppField
            name="email"
            children={(f) => (
              <f.TextField
                label={t('البريد الإلكتروني', 'Email')}
                type="email"
                autoComplete="username"
                placeholder="name@example.com"
                ltr
                required
                autoFocus
              />
            )}
          />
          <div className="relative">
            <form.AppField
              name="password"
              children={(f) => <f.PasswordField label={t('كلمة المرور', 'Password')} required />}
            />
            {/* Outside the <label> (a button can't live in another control's label). */}
            <div className="absolute end-0 top-0 flex">
              <ForgotPassword />
            </div>
          </div>
          <form.AppField
            name="remember"
            children={(f) => (
              <f.CheckboxField
                label={t('تذكرني على هذا الجهاز', 'Keep me signed in on this device')}
              />
            )}
          />
          <form.SubmitButton
            className="mt-2 w-full"
            size="lg"
            pendingLabel={t('جارٍ الدخول…', 'Signing in…')}
          >
            {t('تسجيل الدخول', 'Sign in')}
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>

      {demo && (
        <div className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/40 p-3">
          <InfoIcon className="size-4 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-medium">{t('حساب تجريبي', 'Demo account')}</p>
            {/* Credentials read left to right in both languages. */}
            <p dir="ltr" className="truncate font-mono text-muted-foreground rtl:text-right">
              {demo.email} · {demo.password}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            aria-label={t('املأ البيانات التجريبية', 'Fill in the demo account')}
            onClick={() => {
              form.setFieldValue('email', demo.email)
              form.setFieldValue('password', demo.password)
              setServerError(null)
            }}
          >
            {t('املأ البيانات', 'Fill in')}
          </Button>
        </div>
      )}
    </div>
  )
}

function ForgotPassword() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="rounded-sm text-xs font-normal text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {t('نسيت كلمة المرور؟', 'Forgot password?')}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 text-sm">
        {t(
          'اطلب من مدير النظام إعادة تعيين كلمة المرور، ثم غيّرها من صفحة ملفك الشخصي.',
          'Ask your system administrator to reset it, then change it from your profile page.',
        )}
      </PopoverContent>
    </Popover>
  )
}
