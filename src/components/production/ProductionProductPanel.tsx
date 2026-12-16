import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useWording } from '../../i18n/useWording'
import { ORDER_STATUS_META, orderStatusLabel } from '../../lib/statusLabels'
import { useNavigation } from '../../context/navigation.context'
import { useOrderFiles } from '../../hooks/useOrderFiles'
import { formatDateDe } from '../../lib/formatDate'
import { useProductsByOrderId } from '../../queries/productQueries'
import { useOrderById, useOrdersViewLiveRefresh } from '../../queries/orderQueries'
import { ProductDetail } from '../ProductDetail'
import { StatusBadge } from '../StatusBadge'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.production.productPanel

/**
 * The Production page's main area: the selected product's detail, exactly as the
 * orders view shows it, under a read-only strip naming the order it belongs to.
 * Everything the detail needs from its order (the row, the order's products, the
 * files) is loaded here; the desk's order actions stay on the orders view, one
 * click away. The order and its products follow the database live
 * (`useOrdersViewLiveRefresh`, held here while the page is open), so a status the
 * database moves shows here as it does on the orders view.
 */
export function ProductionProductPanel() {
  const { t } = useWording()
  const { activeOrderId, activeProductId, openProductInOrders } = useNavigation()
  const { data: order, isLoading: orderLoading, isError } = useOrderById(activeOrderId)
  const productsQuery = useProductsByOrderId(activeOrderId)
  const { files, reload: reloadFiles } = useOrderFiles(activeOrderId)
  // The database moves statuses itself (pre-press, the order's finish), so the
  // selected product's order follows it live, as on the orders view.
  useOrdersViewLiveRefresh()

  if (!activeOrderId || !activeProductId) {
    return (
      <div
        data-testid={TEST_IDS.production.placeholder}
        className="flex flex-1 items-center justify-center p-6 text-center text-neutral-500"
      >
        <p>{t('production.product.select')}</p>
      </div>
    )
  }

  if (orderLoading || productsQuery.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <h2>{t('production.product.loading')}</h2>
      </div>
    )
  }

  const product = productsQuery.data?.find(row => row.id === activeProductId) ?? null
  if (isError || !order || !product) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <h2>{t('production.product.notLoaded')}</h2>
      </div>
    )
  }

  return (
    <div
      data-testid={IDS.root}
      data-order-id={order.id}
      data-product-id={product.id}
      className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3"
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
          <h2 data-testid={IDS.customerName} className="text-foreground" title={t('glossary.term.customer')}>
            {order.customers?.name?.trim() || '—'}
          </h2>
          <span className="flex items-center gap-1 text-sm desktop:text-base">
            {t('shared.field.orderNumber')}
            <span data-testid={IDS.orderNumber} className="font-medium text-foreground">
              {order.order_number}
            </span>
          </span>
          <span className="text-sm desktop:text-base">
            {order.deadline
              ? t('shared.deadline.exact', { date: formatDateDe(order.deadline) })
              : t('production.product.noDeadline')}
          </span>
          <StatusBadge label={orderStatusLabel(t, order.status)} meta={ORDER_STATUS_META[order.status]} />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid={IDS.openInOrders}
          title={t('production.product.openInOrdersHint')}
          onClick={() => openProductInOrders(order.id, product.id)}
        >
          <ExternalLink />
          {t('production.product.openInOrders')}
        </Button>
      </header>

      <Separator />

      <ProductDetail orderFiles={files} onOrderFilesChanged={reloadFiles} />
    </div>
  )
}
