import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  fetchOrderById,
  invalidateOrderListsIfCustomerReferenced,
  orderKeys,
  useDeleteOrder,
  useOrdersList,
  type OrdersListFilter,
} from '../queries/orderQueries'
import { fetchProductsByOrderId } from '../queries/productQueries'
import { orderService } from '../services/orderService'
import { type OrderDetailRow } from '../types/database'
import type { LoadedProduct } from '../types/product'
import { Archive, Search } from 'lucide-react'
import { Sidebar, SidebarHeader, SidebarContent, SidebarFooter } from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { TEST_IDS } from '@e2e/support/testIds'
import { DuplicateDialog } from './DuplicateDialog'
import { NewOrderDialog } from './NewOrderDialog'
import { useToast } from './Toast'
import { useConfirm } from './ConfirmDialog'
import { useOrderSelection } from '../hooks/useOrderSelection'
import { ActiveDot } from './orderSidebar/ActiveDot'
import { OrderSidebarSearch } from './orderSidebar/OrderSidebarSearch'
import {
  DeadlineFilterButton,
  DepartmentFilterButton,
  StatusFilterButton,
} from './orderSidebar/OrderSidebarFilters'
import { OrderSidebarBody } from './orderSidebar/OrderSidebarBody'
import {
  isDeadlineFilterActive,
  isDepartmentFilterActive,
  isStatusFilterActive,
  useOrderSidebarFilter,
} from './orderSidebar/useOrderSidebarFilter'
import { fillSlots } from '../i18n/slots'
import { useWording } from '../i18n/useWording'
import { failureMessage } from '../lib/failureMessage'

export function OrderSidebar() {
  const { activeOrderId, setActiveOrder } = useOrderSelection()
  const { filter, selectedStatuses, hasStatusFilter, actions } = useOrderSidebarFilter()
  const [searchOpen, setSearchOpen] = useState(false)

  const { t } = useWording()
  const { showError, showSuccess } = useToast()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const deleteOrder = useDeleteOrder()

  const ordersFilter = useMemo<OrdersListFilter>(
    () => ({
      searchDebounced: filter.searchDebounced,
      statusAll: filter.statusAll,
      selectedStatuses,
      deadlineFrom: filter.deadlineFrom,
      deadlineTo: filter.deadlineTo,
      intakeFrom: filter.intakeFrom,
      intakeTo: filter.intakeTo,
      departments: filter.departments,
      showArchived: filter.showArchived,
    }),
    [filter.searchDebounced, filter.statusAll, selectedStatuses, filter.deadlineFrom, filter.deadlineTo, filter.intakeFrom, filter.intakeTo, filter.departments, filter.showArchived],
  )

  const ordersQuery = useOrdersList(ordersFilter)

  useEffect(() => {
    if (ordersQuery.isError) showError(t('orders.list.notLoaded'))
  }, [ordersQuery.isError, showError, t])

  useEffect(() => {
    return orderService.subscribeToCustomerChanges(customerId => {
      invalidateOrderListsIfCustomerReferenced(queryClient, customerId)
    })
  }, [queryClient])

  // When no status is selected, the orders query is disabled and may hold stale data — render empty.
  const orders = useMemo(
    () => (hasStatusFilter ? ordersQuery.data ?? [] : []),
    [hasStatusFilter, ordersQuery.data],
  )

  const isEmpty = !ordersQuery.isLoading && orders.length === 0
  const isNarrowed =
    filter.searchDebounced.trim() !== '' ||
    isStatusFilterActive(filter) ||
    isDepartmentFilterActive(filter) ||
    isDeadlineFilterActive(filter)

  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false)
  const [duplicateBusy, setDuplicateBusy] = useState(false)
  const [duplicateError, setDuplicateError] = useState<string | null>(null)
  const [duplicateOrder, setDuplicateOrder] = useState<OrderDetailRow | null>(null)
  const [duplicateProducts, setDuplicateProducts] = useState<LoadedProduct[]>([])

  const openDuplicateDialog = useCallback(
    async (orderId: string) => {
      if (duplicateBusy) return
      setDuplicateBusy(true)
      setDuplicateError(null)
      try {
        const orderData = await fetchOrderById(queryClient, orderId)
        if (!orderData) throw new Error('Order not found')
        const productData = await fetchProductsByOrderId(queryClient, orderId)
        setDuplicateOrder(orderData as OrderDetailRow)
        setDuplicateProducts(productData)
        setDuplicateDialogOpen(true)
      } catch (e) {
        const message = failureMessage(e, 'The order could not be duplicated.')
        showError(message)
        setDuplicateError(message)
      } finally {
        setDuplicateBusy(false)
      }
    },
    [duplicateBusy, queryClient, showError]
  )

  const handleDeleteOrder = useCallback(
    async (orderId: string) => {
      const target = orders.find(order => order.id === orderId)
      if (!target) return
      if (target.status !== 'QUOTE') return
      const customerLabel = target.customers?.name?.trim() || target.order_number || target.id
      const confirmed = await confirm({
        title: t('orders.delete.title'),
        description: fillSlots(slots => t('orders.delete.text', slots), {
          customer: (
            <strong key="customer" className="text-foreground font-medium">
              {customerLabel}
            </strong>
          ),
        }),
        confirmLabel: t('orders.list.delete'),
        destructive: true,
      })
      if (!confirmed) return
      try {
        await deleteOrder.mutateAsync({ id: target.id })
        showSuccess(t('orders.delete.done'))
        if (activeOrderId === target.id) setActiveOrder(null)
      } catch (error) {
        showError(failureMessage(error, t('orders.delete.failed')))
      }
    },
    [orders, confirm, deleteOrder, showSuccess, showError, activeOrderId, setActiveOrder, t]
  )

  const searchActive = filter.searchInput.trim() !== ''

  return (
    <Sidebar
      collapsible="none"
      side="left"
      data-testid={TEST_IDS.orders.sidebar.root}
      className="shrink-0 border-r! border-gray-200"
    >
      <SidebarHeader className="border-b border-neutral-200 px-3.5 py-2.5 bg-neutral-50">
        <div className="flex items-center justify-between gap-2 min-h-7">
          <h1 className="font-bold uppercase text-neutral-500">
            {t('glossary.term.orders')}
          </h1>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              title={t('orders.list.search')}
              aria-label={t('orders.list.search')}
              data-testid={TEST_IDS.orders.sidebar.searchToggle}
              aria-pressed={searchOpen}
              onClick={() => setSearchOpen(o => !o)}
              className={cn('relative desktop:hidden', searchOpen && 'bg-muted text-foreground')}
            >
              <Search className="size-3.5" />
              {searchActive && !searchOpen && <ActiveDot />}
            </Button>
            <StatusFilterButton filter={filter} actions={actions} />
            <DepartmentFilterButton filter={filter} actions={actions} />
            <DeadlineFilterButton filter={filter} actions={actions} />
            <Button
              variant="ghost"
              size="icon-sm"
              title={t('orders.list.showArchived')}
              aria-label={t('orders.list.showArchived')}
              data-testid={TEST_IDS.orders.sidebar.archivedToggle}
              aria-pressed={filter.showArchived}
              onClick={() => actions.setShowArchived(!filter.showArchived)}
              className={cn(filter.showArchived && 'bg-muted text-foreground')}
            >
              <Archive className="size-3.5" />
            </Button>
          </div>
        </div>

        <OrderSidebarSearch
          value={filter.searchInput}
          onChange={actions.setSearchInput}
          onClear={actions.clearSearch}
          open={searchOpen}
          className={cn('hidden desktop:flex', searchOpen && 'flex')}
        />
      </SidebarHeader>

      <SidebarContent className="p-0">
        <OrderSidebarBody
          orders={orders}
          activeOrderId={activeOrderId}
          onSelectOrder={setActiveOrder}
          isLoading={ordersQuery.isLoading}
          isFetching={ordersQuery.isFetching}
          isEmpty={isEmpty}
          isNarrowed={isNarrowed}
          onDuplicate={orderId => {
            void openDuplicateDialog(orderId)
          }}
          duplicateBusy={duplicateBusy}
          onDelete={orderId => void handleDeleteOrder(orderId)}
        />
      </SidebarContent>

      <SidebarFooter className="gap-0 border-t border-neutral-200 bg-neutral-50 p-0 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]">
        <NewOrderDialog />
        {duplicateError && (
          <div className="px-3 py-1 text-[11px] text-neutral-500">{duplicateError}</div>
        )}
      </SidebarFooter>

      {duplicateDialogOpen && duplicateOrder && (
        <DuplicateDialog
          order={duplicateOrder}
          products={duplicateProducts}
          onCancel={() => setDuplicateDialogOpen(false)}
          onSuccess={newOrder => {
            setDuplicateDialogOpen(false)
            void queryClient.invalidateQueries({ queryKey: orderKeys.lists })
            setActiveOrder(newOrder.id)
          }}
        />
      )}

    </Sidebar>
  )
}
