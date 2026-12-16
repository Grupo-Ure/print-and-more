import { useWording } from '../i18n/useWording'
import { useNavigation } from '../context/navigation.context'
import { Button } from '@/components/ui/button'
import { TEST_IDS } from '@e2e/support/testIds'

/** Full-area "no access" notice for role-gated pages. UX gating only — RLS and the Edge Function enforce the real rules. */
export function AccessDenied({ description }: { description: string }) {
  const { t } = useWording()
  const { navigate } = useNavigation()
  return (
    <div
      data-testid={TEST_IDS.accessDenied.root}
      className="flex h-full flex-col items-center justify-center gap-3 font-sans"
    >
      <h1 className="text-lg font-semibold">{t('shared.accessDenied.title')}</h1>
      <p className="text-sm text-neutral-500">{description}</p>
      <Button data-testid={TEST_IDS.accessDenied.backToOrders} onClick={() => navigate('orders')}>
        {t('shared.accessDenied.backToOrders')}
      </Button>
    </div>
  )
}
