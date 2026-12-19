import { ChevronDown, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatMinutes } from '../lib/formatMinutes'
import {
  isDeadlineMissed,
  isMissingInfo,
  resolveEffectiveProduct,
  shortProductNumber,
} from '../lib/productShared'
import { DEPARTMENTS, type Department, type ProductStatus } from '../types/database'
import { useWording } from '../i18n/useWording'
import { departmentLabel } from '../lib/departmentLabels'
import { useOrderSelection } from '../hooks/useOrderSelection'
import { useOrderById } from '../queries/orderQueries'
import { useProductsByOrderId } from '../queries/productQueries'
import { useTimeLogMinutesByOrderId } from '../queries/timeLogQueries'
import { ProductContextMenu } from './ProductContextMenu'
import { DeadlineMissedFlag, HighPriorityFlag, MissingInfoFlag } from './Flags'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { PRODUCT_TYPES_BY_DEPARTMENT, productTypeLabel } from '../lib/productTypeLabels'
import { PRODUCT_STATUS_META, productStatusLabel } from '../lib/statusLabels'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.orders.productList

/** The row's status: one dot, in the status's colour, named in the tooltip. */
function ProductStatusDot({ status }: { status: ProductStatus }) {
  const { t } = useWording()
  const label = productStatusLabel(t, status)
  return (
    <span
      role="img"
      title={label}
      aria-label={label}
      className={cn('size-3 shrink-0 rounded-full', PRODUCT_STATUS_META[status].color)}
    />
  )
}

/** The order's products, one row each, with the add-product menu above them. */
export function ProductList() {
  const { t } = useWording()
  const { activeOrderId, activeProductId, productDraft, setActiveProduct } = useOrderSelection()
  const productsQuery = useProductsByOrderId(activeOrderId)
  const orderQuery = useOrderById(activeOrderId)
  const minutesQuery = useTimeLogMinutesByOrderId(activeOrderId)

  const visibleProducts = (productsQuery.data ?? []).filter(product => !product.is_cancelled)
  const order = orderQuery.data
  const minutesByProduct = minutesQuery.data

  // The listed rows are the saved products plus — last, since its sort_order is
  // the append index — the one being added. The draft is derived here and only
  // here: it must never reach the products query, whose data also drives the
  // automatic status logic and "are all products done".
  const hasRows = visibleProducts.length > 0 || productDraft != null

  return (
    // As wide as its widest row needs, no wider: the column has no set width.
    <nav data-testid={IDS.root} className="flex flex-col gap-1 shrink-0">
        <h1>{t('products.title')}</h1>
        <AddProductMenu />
        {!hasRows && !productsQuery.isLoading ? (
          // Takes the list's space so the hint sits in the middle of the column.
          <p
            data-testid={IDS.empty}
            className="flex flex-1 items-center justify-center p-2 text-center text-sm text-muted-foreground"
          >
            {t('products.empty')}
          </p>
        ) : (
        <ul data-testid={IDS.list} className="flex flex-col flex-1 min-h-0 overflow-y-auto [scrollbar-gutter:stable]" aria-label={t('products.title')}>
          {visibleProducts.map(product => (
            <ProductContextMenu key={product.id} product={product}>
            <li
              data-testid={IDS.row}
              data-product-id={product.id}
              data-status={product.status}
              aria-current={product.id === activeProductId ? 'true' : undefined}
              className={cn(
                'flex items-center gap-1.5 w-full cursor-pointer p-2 whitespace-nowrap',
                product.id === activeProductId && 'bg-primary/10',
              )}
              onClick={() => setActiveProduct(product.id)}
              // Right-click selects the row too, so the detail view shows the
              // product the menu is about to act on.
              onContextMenu={() => setActiveProduct(product.id)}
              title={product.product_number}
            >
              <ProductStatusDot status={product.status} />
              <span>{shortProductNumber(product.product_number)}</span>
              {order && isMissingInfo(product, order) && (
                <MissingInfoFlag size={14} testId={IDS.rowMissingInfo} />
              )}
              {order && isDeadlineMissed(product, order) && (
                <DeadlineMissedFlag size={14} testId={IDS.rowDeadlineMissed} />
              )}
              {/* Effective priority: a product without its own override inherits the order's. */}
              {order && resolveEffectiveProduct(product, order).priority === 'HIGH' && (
                <HighPriorityFlag size={14} testId={IDS.rowHighPriority} />
              )}
              {(minutesByProduct?.[product.id] ?? 0) > 0 && (
                <span
                  className="ml-auto pl-1 text-xs text-muted-foreground tabular-nums"
                  title={t('products.list.timeLogged')}
                >
                  {formatMinutes(t, minutesByProduct![product.id])}
                </span>
              )}
            </li>
            </ProductContextMenu>
          ))}
          {productDraft && (
            <li
              data-testid={IDS.draftRow}
              data-department={productDraft.department}
              data-type={productDraft.type}
              aria-current="true"
              // No status dot, flags, time or context menu: there is nothing to
              // release, cancel or print until the product exists. `w-0 min-w-full`:
              // it fills the column without widening it, and its label truncates.
              className="flex items-center gap-1.5 w-0 min-w-full border border-dashed border-primary/50 bg-primary/10 p-2 italic text-muted-foreground"
              title={t('products.new.ofType', { type: productTypeLabel(t, productDraft.type) })}
            >
              <span className="truncate">
                {t('products.new.ofType', { type: productTypeLabel(t, productDraft.type) })}
              </span>
            </li>
          )}
        </ul>
        )}
    </nav>
  )
}

/**
 * "Add product" for the active order: one menu, a department per entry. A
 * department offering several types unfolds them in a submenu on hover; Textile
 * and Other offer one type, so their entry starts the draft itself. Picking a
 * type starts an unsaved draft product, which the detail pane shows as its
 * type's own form — created through that form because a product without a spec
 * would be a product without content.
 * Renders nothing while the order is finished/billed — closed for new work.
 */
function AddProductMenu() {
  const { t } = useWording()
  const { activeOrderId, startProductDraft } = useOrderSelection()
  const orderQuery = useOrderById(activeOrderId)

  const order = orderQuery.data
  const locked = order?.status === 'FINISHED' || order?.status === 'BILLED'
  if (locked || !activeOrderId) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" data-testid={IDS.addProductMenu} className="w-full justify-between">
          <span className="flex items-center gap-1">
            <Plus />
            {t('products.new.add')}
          </span>
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto min-w-44">
        {DEPARTMENTS.map(department => (
          <AddProductEntry
            key={department}
            department={department}
            onPick={type => startProductDraft(department, type)}
          />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** One department of the add-product menu: its types in a submenu, or the entry itself for a single type. */
function AddProductEntry({
  department,
  onPick,
}: {
  department: Department
  onPick: (type: string) => void
}) {
  const { t } = useWording()
  const types = PRODUCT_TYPES_BY_DEPARTMENT[department]

  if (types.length === 1) {
    return (
      <DropdownMenuItem
        data-testid={IDS.addProduct}
        data-department={department}
        onSelect={() => onPick(types[0])}
      >
        {departmentLabel(t, department)}
      </DropdownMenuItem>
    )
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-testid={IDS.addProduct} data-department={department}>
        {departmentLabel(t, department)}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-auto min-w-48">
        {types.map(type => (
          <DropdownMenuItem
            key={type}
            data-testid={IDS.addProductType}
            data-type={type}
            onSelect={() => onPick(type)}
          >
            {productTypeLabel(t, type)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
