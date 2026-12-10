import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toDateOnly } from '../lib/formatDate'
import { formatMinutes } from '../lib/formatMinutes'
import { areAllProductsDone } from '../lib/productShared'
import { formatCustomerAddress } from '../lib/customer'
import {
  type DeliveryChoice,
  type OrderDetailRow,
  type OrderHeaderPatch,
  type PaymentMethod,
  type Priority,
} from '../types/database'
import { useToast } from './Toast'
import { useConfirm } from './ConfirmDialog'
import { useOrderFiles } from '../hooks/useOrderFiles'
import { ProductDetail } from './ProductDetail'
import { ProductDraftPanel } from './products/ProductDraftPanel'
import { ProductList } from './ProductList'
import { useOrderWorkspace } from '../context/order.context'
import { useNavigation } from '../context/navigation.context'
import { useOrderSelection } from '../hooks/useOrderSelection'
import { ReleaseHighlights } from './ReleaseHighlights'
import { useReleaseNotes } from '../queries/releaseNotesQueries'
import { groupReleasesByLine, highlightsMarkdown } from '../lib/releaseNotes'
import { orderKeys, useArchiveOrder, useCancelOrder, useMarkOrderBilled, useOrderById, useSetOrderStatus, useUpdateOrder } from '../queries/orderQueries'
import { useProductsByOrderId } from '../queries/productQueries'
import { useTimeLogMinutesByOrderId } from '../queries/timeLogQueries'
import { useIsAdmin } from '../queries/userQueries'
import './WorkArea.css'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/hooks/use-mobile'
import { ORDER_STATUS_META } from '../lib/statusLabels'
import { Archive, Ban, CheckCircle2, ChevronDown, ChevronUp, Clock, Copy, History, Mail, Package, Settings, ShieldCheck, TriangleAlert } from 'lucide-react'
import { OrderHistory } from './OrderHistory'
import { OrderEmails } from './OrderEmails'
import { EmailBouncedFlag } from './Flags'
import { Separator } from './ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { DeadlinePicker } from './fields/DeadlinePicker'
import { DeliverySelect } from './fields/DeliverySelect'
import { PaymentSelect } from './fields/PaymentSelect'
import { PrioritySelect } from './fields/PrioritySelect'
import { TEST_IDS } from '@e2e/support/testIds'

const HEADER_IDS = TEST_IDS.orders.details.header
const SETTINGS_IDS = TEST_IDS.orders.details.settings
const TAB_IDS = TEST_IDS.orders.details.tabs

type OrderTab = 'products' | 'history' | 'emails'

/** Copies a value to the clipboard and reports the outcome as a toast. */
function useCopyToClipboard() {
  const { showSuccess, showError } = useToast()
  return useCallback(
    async (value: string, label: string) => {
      try {
        await navigator.clipboard.writeText(value)
        showSuccess(`${label} copied to clipboard`)
      } catch {
        showError(`${label} could not be copied`)
      }
    },
    [showSuccess, showError],
  )
}

export function OrderDetails() {
  const { openCustomerDialog } = useOrderWorkspace()
  const { activeOrderId, activeProductId, productDraft, setActiveProduct, clearProductDraft, clearActive } =
    useOrderSelection()
  const { navigate } = useNavigation()
  const { data: releases } = useReleaseNotes()
  const queryClient = useQueryClient()
  const { files, reload: reloadFiles } = useOrderFiles(activeOrderId)
  const [tab, setTab] = useState<OrderTab>('products')
  const { showError } = useToast()
  const copyToClipboard = useCopyToClipboard()
  const confirm = useConfirm()

  const orderQuery = useOrderById(activeOrderId)
  const productsQuery = useProductsByOrderId(activeOrderId)
  const updateOrder = useUpdateOrder()

  const order = orderQuery.data ?? null
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data])
  const loading = orderQuery.isLoading || productsQuery.isLoading
  const isError = orderQuery.isError || productsQuery.isError

  useEffect(() => {
    if (isError) showError('Order could not be loaded')
  }, [isError, showError])

  const visibleProducts = useMemo(
    () => products.filter(product => !product.is_cancelled),
    [products]
  )
  const activeProduct = useMemo(
    () => visibleProducts.find(product => product.id === activeProductId) ?? null,
    [visibleProducts, activeProductId],
  )

  // A finished or billed order takes no new products, and it can close under an
  // open draft (marking the last product done finishes an invoice order by
  // itself), so the draft goes with it rather than offering a save the order
  // would no longer accept.
  const orderClosed = order?.status === 'FINISHED' || order?.status === 'BILLED'
  useEffect(() => {
    if (productDraft != null && orderClosed) clearProductDraft()
  }, [productDraft, orderClosed, clearProductDraft])

  // Select a product when none is, or the selected one is no longer listed. A
  // draft holds the pane deliberately with no product selected, so it is left
  // alone — cancelling it drops back into this effect and reselects.
  useEffect(() => {
    if (productDraft != null) return
    if (visibleProducts.length === 0) {
      if (activeProductId !== null) setActiveProduct(null)
      return
    }
    if (activeProductId == null || !visibleProducts.some(p => p.id === activeProductId)) {
      setActiveProduct(visibleProducts[0].id)
    }
  }, [visibleProducts, activeProductId, productDraft, setActiveProduct])

  // A product number in the History or Emails tab: show that product on the Products tab.
  const openProduct = (productId: string) => {
    setActiveProduct(productId)
    setTab('products')
  }

  const archiveOrder = useArchiveOrder()
  const cancelOrder = useCancelOrder()
  const setOrderStatus = useSetOrderStatus()
  const markBilled = useMarkOrderBilled()

  const handleStartProcessing = async () => {
    if (!order || order.status !== 'QUOTE') return
    const confirmed = await confirm({
      title: 'Start processing this order?',
      description: 'The order moves to In Progress.',
      confirmLabel: 'Start processing',
    })
    if (!confirmed) return
    try {
      await setOrderStatus.mutateAsync({ id: order.id, status: 'IN_PROGRESS' })
    } catch {
      showError('Status could not be changed')
    }
  }

  const handleMarkFinished = async () => {
    if (!order || order.status !== 'IN_PROGRESS') return
    // Cash orders are settled at the counter — they skip FINISHED (no invoice
    // step) and close terminally (BILLED + archived) in this single action.
    if (order.payment_method === 'CASH') {
      const confirmed = await confirm({
        title: 'Finish and close this cash order?',
        description: 'Paid in cash — no invoice step. The order is closed and becomes read-only.',
        confirmLabel: 'Finish & close',
      })
      if (!confirmed) return
      try {
        await markBilled.mutateAsync({ id: order.id })
      } catch {
        showError('Order could not be closed')
      }
      return
    }
    const confirmed = await confirm({
      title: 'Mark this order as finished?',
      confirmLabel: 'Mark finished',
    })
    if (!confirmed) return
    try {
      await setOrderStatus.mutateAsync({ id: order.id, status: 'FINISHED' })
    } catch {
      showError('Status could not be changed')
    }
  }

  const handleReopenOrder = async () => {
    if (!order || order.status !== 'FINISHED') return
    const confirmed = await confirm({
      title: 'Reopen this order?',
      description: 'The order goes back to In Progress.',
      confirmLabel: 'Reopen',
    })
    if (!confirmed) return
    try {
      await setOrderStatus.mutateAsync({ id: order.id, status: 'IN_PROGRESS' })
    } catch {
      showError('Status could not be changed')
    }
  }

  const handleMarkInvoiced = async () => {
    if (!order || order.status !== 'FINISHED') return
    const confirmed = await confirm({
      title: 'Mark this order as invoiced?',
      description: 'The order is closed and becomes read-only.',
      confirmLabel: 'Mark invoiced',
    })
    if (!confirmed) return
    try {
      await markBilled.mutateAsync({ id: order.id })
    } catch {
      showError('Order could not be marked as invoiced')
    }
  }

  const handleArchive = async () => {
    const confirmed = await confirm({
      title: 'Archive this order?',
      description: 'It will be hidden from the main list.',
      confirmLabel: 'Archive',
    })
    if (!confirmed) return
    try {
      await archiveOrder.mutateAsync({ id: order!.id })
      clearActive()
    } catch {
      showError('Order could not be archived')
    }
  }

  const handleCancelOrder = async () => {
    const confirmed = await confirm({
      title: 'Cancel this order?',
      description: 'All products will be cancelled and the order hidden.',
      confirmLabel: 'Cancel order',
      destructive: true,
    })
    if (!confirmed) return
    try {
      await cancelOrder.mutateAsync({ id: order!.id })
      clearActive()
    } catch {
      showError('Order could not be cancelled')
    }
  }

  const saveOrderHeader = useCallback(
    async (patch: OrderHeaderPatch) => {
      if (!activeOrderId) return
      // The database records each changed field (SETTINGS_CHANGED).
      try {
        await updateOrder.mutateAsync({ id: activeOrderId, patch })
      } catch {
        showError('Order could not be saved')
      }
    },
    [activeOrderId, updateOrder, showError]
  )

  if (!activeOrderId) {
    const latestRelease = groupReleasesByLine(releases ?? [])[0]?.latest
    const hasHighlights = latestRelease != null && highlightsMarkdown(latestRelease.body ?? '') !== ''

    return (
      <div data-testid={TEST_IDS.orders.welcome} className="flex flex-col w-full h-full items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-1">
          <h1 className="tracking-widest">Welcome</h1>
          <h2>Select an order on the left to view its details and products.</h2>
        </div>

        {hasHighlights && (
          <div
            data-testid={TEST_IDS.orders.releaseHighlights}
            className="flex w-full max-w-sm flex-col gap-2 rounded-md border border-neutral-200 p-4"
          >
            <ReleaseHighlights release={latestRelease} maxItems={3} />
            <button
              type="button"
              data-testid={TEST_IDS.orders.releaseNotesLink}
              onClick={() => navigate('releaseNotes')}
              className="self-start text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              See all release notes
            </button>
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col w-full h-full items-center justify-center">
        <h2>Loading order…</h2>
      </div>
    )
  }

  if (isError && !order) {
    return (
      <div className="flex flex-col w-full h-full items-center justify-center">
        <h2>Order could not be loaded.</h2>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex flex-col w-full h-full items-center justify-center gap-2">
        <h2>Order not found.</h2>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          {/* The order row is gone, so only the id from the URL is known — no order number. */}
          <p>
            <span className="font-medium">Order ID:</span>{' '}
            <span className="font-mono">{activeOrderId}</span>
          </p>
          <Button
            onClick={() => void copyToClipboard(activeOrderId, 'Order ID')}
            title="Copy order ID"
            aria-label="Copy order ID"
            variant="ghost"
            size="icon-sm"
          >
            <Copy />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <main
      data-testid={TEST_IDS.orders.details.root}
      data-order-id={order.id}
      data-customer-id={order.customers?.id}
      data-status={order.status}
      className="flex flex-col gap-2 p-3 flex-1 min-h-0"
    >
      <div className="">
        <OrderHeader
          order={order}
          allProductsDone={areAllProductsDone(visibleProducts)}
          onEditCustomer={() =>
            openCustomerDialog(order?.customers ?? null, {
              onSaved: () => {
                if (activeOrderId) {
                  void queryClient.invalidateQueries({ queryKey: orderKeys.byId(activeOrderId) })
                }
              },
            })
          }
          onArchive={() => void handleArchive()}
          onCancelOrder={() => void handleCancelOrder()}
          onStartProcessing={() => void handleStartProcessing()}
          onMarkFinished={() => void handleMarkFinished()}
          onMarkInvoiced={() => void handleMarkInvoiced()}
          onReopenOrder={() => void handleReopenOrder()}
          archivePending={archiveOrder.isPending}
          cancelPending={cancelOrder.isPending}
          statusPending={setOrderStatus.isPending || markBilled.isPending}
        >
          <OrderSettings order={order} onSave={saveOrderHeader} />
        </OrderHeader>
      </div>

      {/* Kept across order switches, like the product tab: flipping through
          orders on History shows each one's history. */}
      <Tabs value={tab} onValueChange={value => setTab(value as OrderTab)} className="flex-1 min-h-0">
        <TabsList variant="line" aria-label="Order sections">
          <TabsTrigger value="products" data-testid={TAB_IDS.products} className="px-3 text-base">
            <Package />
            Products
          </TabsTrigger>
          <TabsTrigger value="history" data-testid={TAB_IDS.history} className="px-3 text-base">
            <History />
            History
          </TabsTrigger>
          <TabsTrigger value="emails" data-testid={TAB_IDS.emails} className="px-3 text-base">
            <Mail />
            Emails
          </TabsTrigger>
        </TabsList>

        <Separator />

        <TabsContent value="products" className="flex gap-2 min-h-0">
          <ProductList />

          <Separator orientation="vertical" />

          {/* A flex column so the product detail can stretch to the bottom of the column.
              It scrolls, so it clips: it reaches a little above its content
              (-mt / pt) to leave the assignee picker's attention ring whole. */}
          <div className="-mt-1.5 flex flex-1 min-w-0 flex-col overflow-y-auto pt-1.5">
            {productDraft ? (
              <ProductDraftPanel
                // A fresh form per type, so nothing typed into one type's form
                // survives into another's.
                key={productDraft.type}
                orderId={order.id}
                draft={productDraft}
                orderFiles={files}
                // Append index — cancelled products hold their place, as they do
                // for every other product of the order.
                sortOrder={products.length}
              />
            ) : activeProduct ? (
              <ProductDetail orderFiles={files} onOrderFilesChanged={reloadFiles} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                <p className="text-sm text-muted-foreground">No products yet.</p>
                {/* The department buttons live at the top of the product list; a
                    finished/billed order has none, so no hint either. */}
                {order.status !== 'FINISHED' && order.status !== 'BILLED' && (
                  <p className="text-sm text-muted-foreground">Pick a department on the left to add one.</p>
                )}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="history" className="min-h-0">
          <OrderHistory orderId={order.id} onOpenProduct={openProduct} />
        </TabsContent>

        <TabsContent value="emails" className="min-h-0">
          <OrderEmails orderId={order.id} onOpenProduct={openProduct} />
        </TabsContent>
      </Tabs>
    </main>
  )
}

type OrderHeaderProps = {
  order: OrderDetailRow
  /** True when the order has ≥1 non-cancelled product. */
  /** True when the order has ≥1 non-cancelled product and every one of them is DONE. */
  allProductsDone: boolean
  onEditCustomer: () => void
  onArchive: () => void
  onCancelOrder: () => void
  onStartProcessing: () => void
  onMarkFinished: () => void
  onMarkInvoiced: () => void
  onReopenOrder: () => void
  archivePending: boolean
  cancelPending: boolean
  statusPending: boolean
  /** The order settings row, shown with the header's foldable details. */
  children: ReactNode
}

function OrderHeader({ order, allProductsDone, onEditCustomer, onArchive, onCancelOrder, onStartProcessing, onMarkFinished, onMarkInvoiced, onReopenOrder, archivePending, cancelPending, statusPending, children }: OrderHeaderProps) {
  const customerDisplayName = order.customers?.name?.trim() || '—'
  const customerEmail = order.customers?.email?.trim() || ''
  const customerEmailBouncedAt = order.customers?.email_bounced_at ?? null
  const customerPhone = order.customers?.phone?.trim() || ''
  const customerAddress = formatCustomerAddress(order.customers)
  const copyToClipboard = useCopyToClipboard()
  const minutesQuery = useTimeLogMinutesByOrderId(order.id)
  const totalMinutes = Object.values(minutesQuery.data ?? {}).reduce((sum, m) => sum + m, 0)
  const { isAdmin } = useIsAdmin()
  // The settings fold away to leave the height to the product: open on a desktop screen, folded on a compact
  // one, until the toggle is used.
  const isCompact = useIsMobile()
  const [detailsOverride, setDetailsOverride] = useState<boolean | null>(null)
  const detailsOpen = detailsOverride ?? !isCompact

  return (
    <header className="flex flex-col">
      <QuoteBanner show={order.status === 'QUOTE'} pending={statusPending} onStartProcessing={onStartProcessing} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="flex items-center">
          <h1 data-testid={HEADER_IDS.customerName} title="Customer">
            {customerDisplayName}
          </h1>
          <Button
            onClick={onEditCustomer}
            title="Edit customer"
            aria-label="Edit customer"
            data-testid={HEADER_IDS.editCustomer}
            variant="ghost"
            size="icon-sm"
          >
            <Settings />
          </Button>
        </div>
        {/* The order number first, so it keeps its place whichever contact details
            the customer has. `contents`: each detail is an item of the row itself,
            so a narrow pane wraps them one at a time and the actions share the last line. */}
        <div className="contents text-sm text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="text-sm desktop:text-base">Order:</span>
            <div className="flex items-center gap-1">
              <h2 data-testid={HEADER_IDS.orderNumber} className="text-base desktop:text-lg" title="Order number">
                {order.order_number}
              </h2>
              <Button
                onClick={() => copyToClipboard(order.order_number, 'Order number')}
                title="Copy order number"
                aria-label="Copy order number"
                data-testid={HEADER_IDS.copyOrderNumber}
                variant="ghost"
                size="icon-sm"
              >
                <Copy />
              </Button>
            </div>
            {totalMinutes > 0 && (
              <span
                data-testid={HEADER_IDS.totalTime}
                className="flex items-center gap-1 text-sm tabular-nums"
                title="Total time logged across all products"
              >
                <Clock size={14} />
                {formatMinutes(totalMinutes)}
              </span>
            )}
          </div>
          {customerEmail && (
            <div className="flex items-center gap-1">
              <p data-testid={HEADER_IDS.customerEmail} title="Email">
                <span className="font-medium">Email:</span> {customerEmail}
              </p>
              {customerEmailBouncedAt && (
                <EmailBouncedFlag size={14} testId={HEADER_IDS.emailBounced} bouncedAt={customerEmailBouncedAt} />
              )}
              <Button
                onClick={() => copyToClipboard(customerEmail, 'Email')}
                title="Copy email"
                aria-label="Copy email"
                data-testid={HEADER_IDS.copyCustomerEmail}
                variant="ghost"
                size="icon-sm"
              >
                <Copy />
              </Button>
            </div>
          )}
          {customerPhone && (
            <div className="flex items-center gap-1">
              <p data-testid={HEADER_IDS.customerPhone} title="Phone">
                <span className="font-medium">Phone:</span> {customerPhone}
              </p>
              <Button
                onClick={() => copyToClipboard(customerPhone, 'Phone number')}
                title="Copy phone number"
                aria-label="Copy phone number"
                data-testid={HEADER_IDS.copyCustomerPhone}
                variant="ghost"
                size="icon-sm"
              >
                <Copy />
              </Button>
            </div>
          )}
          {customerAddress && (
            <div className="flex items-center gap-1">
              <p data-testid={HEADER_IDS.customerAddress} title="Address">
                <span className="font-medium">Address:</span> {customerAddress}
              </p>
              <Button
                onClick={() => copyToClipboard(customerAddress, 'Address')}
                title="Copy address"
                aria-label="Copy address"
                data-testid={HEADER_IDS.copyCustomerAddress}
                variant="ghost"
                size="icon-sm"
              >
                <Copy />
              </Button>
            </div>
          )}
        </div>
        <div className="ml-auto flex items-center gap-1">
          {(order.status === 'FINISHED' || order.status === 'BILLED') && (
            <span
              data-testid={HEADER_IDS.doneNotice}
              className="mr-2 flex items-center gap-2 text-lg font-medium text-green-500"
            >
              <CheckCircle2 size={16} className="shrink-0" />
              This order is done and can no longer be modified.
            </span>
          )}
          {isAdmin && order.status === 'FINISHED' && (
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="text-blue-500 hover:text-blue-500"
              title="Admin-only action"
              data-testid={HEADER_IDS.reopen}
              disabled={statusPending}
              onClick={onReopenOrder}
            >
              <ShieldCheck className="shrink-0" />
              Reopen order
            </Button>
          )}
          <OrderLifecycleButton
            status={order.status}
            paymentMethod={order.payment_method}
            allProductsDone={allProductsDone}
            pending={statusPending}
            onMarkFinished={onMarkFinished}
            onMarkInvoiced={onMarkInvoiced}
          />
          {order.status !== 'BILLED' && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Archive order"
              aria-label="Archive order"
              data-testid={HEADER_IDS.archive}
              disabled={archivePending || cancelPending}
              onClick={onArchive}
            >
              <Archive />
            </Button>
          )}
          {order.status !== 'BILLED' && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Cancel order"
              aria-label="Cancel order"
              data-testid={HEADER_IDS.cancel}
              disabled={archivePending || cancelPending}
              onClick={onCancelOrder}
              className="text-destructive hover:text-destructive"
            >
              <Ban />
            </Button>
          )}
        </div>
      </div>
      {/* Stays mounted so the fold can animate: the grid row runs between
          nothing and the content's own height. Inert while folded, so the
          hidden fields take no focus. */}
      <div
        inert={!detailsOpen}
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
          detailsOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        {/* The padding keeps the fields' focus rings clear of the clipping edge. */}
        <div className="-mx-1 min-h-0 overflow-hidden px-1 pb-1">
          {children}
        </div>
      </div>
      <button
        type="button"
        data-testid={HEADER_IDS.detailsToggle}
        aria-expanded={detailsOpen}
        onClick={() => setDetailsOverride(!detailsOpen)}
        className="mt-1 flex h-5 w-full cursor-pointer items-center justify-center gap-1 border-b border-border text-xs text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        {detailsOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {detailsOpen ? 'Hide order details' : 'Show order details'}
      </button>
    </header>
  );
}

type OrderLifecycleButtonProps = {
  status: OrderDetailRow['status']
  paymentMethod: OrderDetailRow['payment_method']
  allProductsDone: boolean
  pending: boolean
  onMarkFinished: () => void
  onMarkInvoiced: () => void
}

/**
 * The forward action of an order past quote: IN_PROGRESS → "Mark finished",
 * FINISHED → "Mark as invoiced". Both require every non-cancelled product to
 * be DONE; otherwise no button renders. A quote's "Start processing" is on
 * `QuoteBanner`.
 * An invoice order normally finishes on its own the moment its last product is
 * done (the database's `fn_finish_order_if_done`), so "Mark finished" is the
 * manual fallback — after an admin reopened the order, say.
 * Cash orders skip FINISHED: their IN_PROGRESS action is "Finish & close",
 * which goes straight to BILLED (handled inside onMarkFinished).
 */
type LifecycleAction = {
  label: string
  target: OrderDetailRow['status']
  onClick: () => void
}

function OrderLifecycleButton({ status, paymentMethod, allProductsDone, pending, onMarkFinished, onMarkInvoiced }: OrderLifecycleButtonProps) {
  let action: LifecycleAction | null = null
  switch (status) {
    case 'QUOTE':
      break
    case 'IN_PROGRESS':
      if (allProductsDone) {
        action =
          paymentMethod === 'CASH'
            ? { label: 'Finish & close (cash)', target: 'BILLED', onClick: onMarkFinished }
            : { label: 'Mark finished', target: 'FINISHED', onClick: onMarkFinished }
      }
      break
    case 'FINISHED':
      if (allProductsDone) {
        action = { label: 'Mark as invoiced', target: 'BILLED', onClick: onMarkInvoiced }
      }
      break
    case 'BILLED':
      break
  }

  if (!action) return null

  return (
    <Button
      type="button"
      variant="default"
      data-testid={HEADER_IDS.lifecycle}
      data-target={action.target}
      className={cn(
        'h-9 px-5 text-base desktop:h-10 desktop:px-6 desktop:text-lg rounded-full',
        ORDER_STATUS_META[action.target].color,
        ORDER_STATUS_META[action.target].hoverColor,
      )}
      disabled={pending}
      onClick={action.onClick}
    >
      {action.label}
    </Button>
  )
}

/**
 * The quote's banner, above everything else in the header: why the products
 * wait, and the step that starts them. It slides in and out with the status
 * and takes no room otherwise. Its content stays mounted until the slide out
 * has run, then goes, so the order has one lifecycle button at a time.
 */
function QuoteBanner({ show, pending, onStartProcessing }: { show: boolean; pending: boolean; onStartProcessing: () => void }) {
  const [mounted, setMounted] = useState(show)
  if (show && !mounted) setMounted(true)

  useEffect(() => {
    if (show) return
    const timer = setTimeout(() => setMounted(false), 250)
    return () => clearTimeout(timer)
  }, [show])

  return (
    <div
      inert={!show}
      className={cn(
        'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
        show ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
      )}
    >
      <div className="min-h-0 overflow-hidden">
        {mounted && (
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-primary px-3 py-1.5 text-primary-foreground">
            <span data-testid={HEADER_IDS.quoteNotice} className="flex items-center gap-2 text-sm font-medium desktop:text-base">
              <TriangleAlert size={16} className="shrink-0" />
              Products cannot move to pre-press until you start processing the order.
            </span>
            <Button
              type="button"
              variant="outline"
              data-testid={HEADER_IDS.lifecycle}
              data-target="IN_PROGRESS"
              className="h-8 rounded-full border-transparent bg-background px-5 text-base text-foreground hover:bg-background/90 hover:text-foreground"
              disabled={pending}
              onClick={onStartProcessing}
            >
              Start processing
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

type OrderSettingsProps = {
  order: OrderDetailRow
  onSave: (patch: OrderHeaderPatch) => void
}

function OrderSettings({ order, onSave }: OrderSettingsProps) {
  const [headerDeadline, setHeaderDeadline] = useState('')
  const [headerDelivery, setHeaderDelivery] = useState<DeliveryChoice>('PICKUP')
  const [headerPriority, setHeaderPriority] = useState<Priority>('NORMAL')
  const [headerPayment, setHeaderPayment] = useState<PaymentMethod>('INVOICE')
  const headerSnapshot = useRef<{
    deadline: string | null
    delivery: DeliveryChoice | null
    priority: Priority
    payment_method: PaymentMethod
  }>({ deadline: null, delivery: null, priority: 'NORMAL', payment_method: 'INVOICE' })

  useEffect(() => {
    const rawDeadline = order.deadline
    const isoDate = toDateOnly(rawDeadline) ?? ''
    // eslint-disable-next-line react-hooks/set-state-in-effect -- form mirrors server row
    setHeaderDeadline(isoDate)
    setHeaderDelivery(order.delivery ?? 'PICKUP')
    setHeaderPriority(order.priority)
    setHeaderPayment(order.payment_method)
    headerSnapshot.current = {
      deadline: rawDeadline,
      delivery: order.delivery,
      priority: order.priority,
      payment_method: order.payment_method,
    }
  }, [order])


  return (
    <section
      data-testid={SETTINGS_IDS.root}
      className="flex flex-wrap items-end gap-x-4 gap-y-2"
      aria-label="Order meta"
    >
      <SettingField label="Deadline">
        <DeadlinePicker
          testId={SETTINGS_IDS.deadline}
          calendarTestId={SETTINGS_IDS.deadlineCalendar}
          value={headerDeadline}
          onChange={value => {
            setHeaderDeadline(value)
            if (value !== toDateOnly(headerSnapshot.current.deadline)) {
              onSave({ deadline: value })
            }
          }}
        />
      </SettingField>
      <SettingField label="Delivery">
        <DeliverySelect
          testId={SETTINGS_IDS.delivery}
          value={headerDelivery}
          onChange={value => {
            setHeaderDelivery(value)
            if (value !== headerSnapshot.current.delivery) {
              onSave({ delivery: value })
            }
          }}
        />
      </SettingField>
      <SettingField label="Priority">
        <PrioritySelect
          testId={SETTINGS_IDS.priority}
          value={headerPriority}
          onChange={value => {
            setHeaderPriority(value)
            if (value !== headerSnapshot.current.priority) {
              onSave({ priority: value })
            }
          }}
        />
      </SettingField>
      <SettingField label="Payment">
        <PaymentSelect
          testId={SETTINGS_IDS.payment}
          value={headerPayment}
          onChange={value => {
            setHeaderPayment(value)
            if (value !== headerSnapshot.current.payment_method) {
              onSave({ payment_method: value })
            }
          }}
        />
      </SettingField>
    </section>
  )
}

/** One field of the order settings row with its name above it. */
function SettingField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}
