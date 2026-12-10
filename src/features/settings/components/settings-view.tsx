import { DatabaseIcon, RotateCcwIcon, ShieldIcon, UserPlusIcon } from 'lucide-react'
import { ErrorState, PageHeader } from '@/components/common'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFirmSettings, useResetDemoData } from '../hooks/use-settings'
import { SETTINGS_TABS, type SettingsTab } from '../types'
import { FirmSettingsForm } from './firm-settings-form'
import { NumberingSettingsForm } from './numbering-settings-form'
import { TaxSettingsForm } from './tax-settings-form'
import { L, type LocalizedText, t } from '@/lib/i18n'

const TAB_LABELS: Record<SettingsTab, LocalizedText> = {
  firm: L('بيانات المكتب', 'Firm details'),
  tax: L('الضريبة والسنة المالية', 'VAT & fiscal year'),
  numbering: L('الترقيم', 'Numbering'),
  users: L('المستخدمون والصلاحيات', 'Users & roles'),
  data: L('البيانات', 'Data'),
}

export interface SettingsViewProps {
  tab: SettingsTab
  onTabChange: (tab: SettingsTab) => void
}

export function SettingsView({ tab, onTabChange }: SettingsViewProps) {
  const query = useFirmSettings()
  return (
    <>
      <PageHeader
        title={t('الإعدادات', 'Settings')}
        description={t(
          'بيانات المكتب والضريبة والسنة المالية وترقيم المستندات.',
          'Firm details, VAT, fiscal year and document numbering.',
        )}
      />
      {query.isPending ? (
        <Skeleton className="h-96 w-full" />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <Tabs value={tab} onValueChange={(v) => onTabChange(v as SettingsTab)}>
          <TabsList className="mb-4 h-auto flex-wrap">
            {SETTINGS_TABS.map((key) => (
              <TabsTrigger key={key} value={key}>
                {t(TAB_LABELS[key])}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="firm">
            <FirmSettingsForm settings={query.data} />
          </TabsContent>
          <TabsContent value="tax">
            <TaxSettingsForm settings={query.data} />
          </TabsContent>
          <TabsContent value="numbering">
            <NumberingSettingsForm settings={query.data} />
          </TabsContent>
          <TabsContent value="users">
            <UsersPlaceholder />
          </TabsContent>
          <TabsContent value="data">
            <DemoData />
          </TabsContent>
        </Tabs>
      )}
    </>
  )
}

const ROLES = [
  {
    name: L('مدير النظام', 'Administrator'),
    scope: L(
      'كل الصلاحيات: الإعدادات، الحسابات، الترحيل والإلغاء.',
      'Full access: settings, accounts, posting and cancelling.',
    ),
  },
  {
    name: L('محاسب', 'Accountant'),
    scope: L(
      'المستندات والقيود والتقارير؛ بدون الإعدادات.',
      'Documents, entries and reports; no settings.',
    ),
  },
  {
    name: L('محامٍ', 'Lawyer'),
    scope: L(
      'الموكلون والقضايا وعروض الأسعار؛ عرض الكشوف فقط.',
      'Clients, cases and quotes; statements are view-only.',
    ),
  },
]

function UsersPlaceholder() {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <CardTitle>{t('المستخدمون والصلاحيات', 'Users & roles')}</CardTitle>
          <CardDescription>
            {t(
              'تتطلب إدارة المستخدمين وتسجيل الدخول ربط النظام بالخادم. الأدوار المقترحة موضحة أدناه.',
              'Managing users and sign-in needs the app to be connected to a server. The suggested roles are shown below.',
            )}
          </CardDescription>
        </div>
        <Button disabled title={t('تتوفر بعد ربط الخادم', 'Available once a server is connected')}>
          <UserPlusIcon />
          {t('دعوة مستخدم', 'Invite user')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        <table className="w-full text-sm">
          <caption className="sr-only">{t('المستخدمون', 'Users')}</caption>
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="py-2 text-start font-medium">
                {t('المستخدم', 'User')}
              </th>
              <th scope="col" className="py-2 text-start font-medium">
                {t('الدور', 'Role')}
              </th>
              <th scope="col" className="py-2 text-start font-medium">
                {t('الحالة', 'Status')}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="py-2">{t('المستخدم الحالي', 'Current user')}</td>
              <td className="py-2">{t('مدير النظام', 'Administrator')}</td>
              <td className="py-2">
                <Badge variant="success">{t('نشط', 'Active')}</Badge>
              </td>
            </tr>
          </tbody>
        </table>
        <ul className="grid gap-3 md:grid-cols-3">
          {ROLES.map((r) => (
            <li key={t(r.name)} className="rounded-lg border p-3">
              <p className="flex items-center gap-2 font-medium">
                <ShieldIcon className="size-4 text-muted-foreground" />
                {t(r.name)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{t(r.scope)}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function DemoData() {
  const reset = useResetDemoData()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DatabaseIcon className="size-5 text-muted-foreground" />
          {t('البيانات التجريبية', 'Sample data')}
        </CardTitle>
        <CardDescription>
          {t(
            'يعمل النظام حاليًا بخادم تجريبي يحفظ البيانات في هذا المتصفح فقط. يمكنك استعادة البيانات التجريبية الأصلية في أي وقت.',
            'The app currently runs on a mock server that saves data only in this browser. You can restore the original sample data at any time.',
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="text-destructive" disabled={reset.isPending}>
              <RotateCcwIcon />
              {t('استعادة البيانات التجريبية', 'Restore sample data')}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('استعادة البيانات التجريبية؟', 'Restore sample data?')}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t(
                  'ستُحذف كل البيانات التي أدخلتها في هذا المتصفح (موكلون، مستندات، قيود، إعدادات) وتعود البيانات التجريبية الأصلية. لا يمكن التراجع.',
                  "Everything you entered in this browser (clients, documents, entries, settings) will be deleted and the original sample data restored. This can't be undone.",
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('إلغاء', 'Cancel')}</AlertDialogCancel>
              <AlertDialogAction destructive onClick={() => reset.mutate()}>
                {t('استعادة', 'Restore')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}
