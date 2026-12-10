import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '@/components/common'
import { ChartOfAccounts } from '@/features/accounts'
import { useAccountBalances } from '@/features/journal'
import { t } from '@/lib/i18n'

export const Route = createFileRoute('/accounts/')({
  component: AccountsPage,
})

function AccountsPage() {
  const navigate = useNavigate()
  const { balances, isPending } = useAccountBalances()
  return (
    <>
      <PageHeader
        title={t('دليل الحسابات', 'Chart of accounts')}
        description={t(
          'شجرة الحسابات بالأكواد — الأرصدة على الطبيعة الطبيعية لكل حساب ومجمّعة على المستويات الأعلى.',
          "The chart of accounts by code — balances on each account's normal side, rolled up to the higher levels.",
        )}
      />
      <ChartOfAccounts
        balances={balances}
        balancesLoading={isPending}
        onOpenLedger={(accountId) => void navigate({ to: '/ledger', search: { accountId } })}
      />
    </>
  )
}
