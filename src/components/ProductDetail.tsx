import { useState } from 'react'
import { Ban, Clock, FileDown, MoreVertical, Package, Paperclip, SlidersHorizontal, Trash2 } from 'lucide-react'
import {
  useEffectiveProduct,
  useProductById,
  useProductFilesByOrderId,
  useSetProductAssignee,
} from '../queries/productQueries'
import { useProductRemoval } from '../hooks/useProductRemoval'
import { useStockAvailability } from '../queries/stockQueries'
import { generateAndDownloadProductionSheet } from '../lib/pdf/productionSheet'
import { useOrderById } from '../queries/orderQueries'
import { useOrderSelection } from '../hooks/useOrderSelection'
import { useWording } from '../i18n/useWording'
import { departmentLabel } from '../lib/departmentLabels'
import { isMissingAssignee } from '../lib/productShared'
import { EmployeeCombobox } from './fields/EmployeeCombobox'
import { ProductSettingsSection } from './productDetail/ProductSettingsSection'
import { ProductTimeLogs, QuickTimeLog } from './ProductTimeLogs'
import { OrderFiles } from './OrderFiles'
import { useToast } from './Toast'
import { ProductBasicInfo } from './products/ProductBasicInfo'
import type { FileRow } from '../services/fileService'
import { StatusBadge } from './StatusBadge'
import { PRODUCT_STATUS_META, productStatusLabel } from '../lib/statusLabels'
import { ProductReleaseButton } from './ProductReleaseButton'
import { ProductProductionBanner } from './ProductProductionBanner'
import { Button } from './ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu'
import './WorkArea.css'
import { Separator } from './ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { TEST_IDS } from '@e2e/support/testIds'
import { failureMessage } from '../lib/failureMessage'

const IDS = TEST_IDS.orders.productDetail

type ProductTab = 'basicInfo' | 'timeLogs' | 'settings' | 'files'

/**
 * The detail view of the selected product — the order's workspace centre and,
 * through the production panel, the production view's too. The header carries
 * the whole workflow (assignee, status, PDF, removal, release); the tabs carry
 * the content: the product's own spec form, its time logs, its setting
 * overrides, and the order's files.
 */
export function ProductDetail({
  orderFiles,
  onOrderFilesChanged,
}: {
  orderFiles: FileRow[]
  onOrderFilesChanged: () => void | Promise<void>
}) {
  const { activeOrderId, activeProductId } = useOrderSelection()
  const { data: order } = useOrderById(activeOrderId)
  const product = useProductById(activeOrderId, activeProductId) // raw row (override/inherit state)
  const effectiveProduct = useEffectiveProduct(activeOrderId, activeProductId) // inherited fields resolved
  const setProductAssignee = useSetProductAssignee()
  const removal = useProductRemoval(product)
  const { data: fileAssignments = [] } = useProductFilesByOrderId(activeOrderId)
  // Only fetched for a STAMP/TEXTILE product in pre-press; empty otherwise.
  const { data: shortages = [] } = useStockAvailability(product)
  const { t } = useWording()
  const { showError } = useToast()
  // Not reset on a product switch: stepping through the products keeps the same
  // tab open (e.g. checking every product's time logs in turn).
  const [tab, setTab] = useState<ProductTab>('basicInfo')

  if (!order || !product || !effectiveProduct) return null

  const handleDownloadPdf = async () => {
    const ok = await generateAndDownloadProductionSheet(product.id, order.id, t)
    if (!ok) showError(t('products.header.pdfFailed'))
  }

  // Any role may reassign a product; the database records the change (ASSIGNEE_CHANGED).
  const handleAssigneeChange = (assignee: { id: string; name: string } | null) => {
    if ((assignee?.id ?? null) === (product.assignee_id ?? null)) return
    setProductAssignee.mutate(
      { id: product.id, orderId: product.order_id, assigneeId: assignee?.id ?? null },
      { onError: error => showError(failureMessage(error, t('products.header.assigneeFailed'))) },
    )
  }


  // Once DONE the product is read-only.
  const isDone = product.status === 'DONE'

  // Work starts in pre-press: a product in setup can still be deleted, and its
  // time logs would go with it, so the database refuses a log before then.
  const canLogTime = product.status !== 'IN_SETUP' && !isDone

  // Past setup somebody has to own the product; flag the picker while nobody does.
  const needsAssignee = isMissingAssignee(product)

  const fileIds = fileAssignments
    .filter(assignment => assignment.product_id === product.id)
    .map(assignment => assignment.file_id)
  // The product's own files on the Files tab: its attachments, and a textile
  // batch's artwork, which its designs hold rather than the attachments.
  const designFileIds =
    'designs' in product ? product.designs.flatMap(design => (design.file_id ? [design.file_id] : [])) : []
  const productFileIds = [...new Set([...fileIds, ...designFileIds])]

  return (
    <div
      data-testid={IDS.root}
      data-product-id={product.id}
      data-status={product.status}
      data-department={product.department}
      // Fills the hosting column so the basic-info tab can pin its quick-log
      // widget to the bottom; taller content still scrolls in the host.
      className="flex flex-1 flex-col gap-2"
    >
      {/* One row: what the product is and who has it on the left, what can be
          done with it on the right. It wraps only where the pane is too narrow. */}
      <div aria-label={t('glossary.term.product')} className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 data-testid={IDS.title} className="flex items-baseline gap-2">
          {departmentLabel(t, product.department)}
          <span>-</span>
          {product.product_number}
        </h1>
        <span data-testid={IDS.status} data-status={product.status} className="contents">
          <StatusBadge label={productStatusLabel(t, product.status)} meta={PRODUCT_STATUS_META[product.status]} />
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">{t('products.header.assignedTo')}</span>
          <EmployeeCombobox
            // A fresh picker per product, so switching to an assigned product
            // does not play the settle meant for assigning this one.
            key={product.id}
            testId={IDS.assignee}
            userOptionTestId={IDS.assigneeOption}
            value={product.assignee_id}
            onChange={handleAssigneeChange}
            disabled={isDone || setProductAssignee.isPending}
            attention={needsAssignee}
          />
          {needsAssignee && (
            <span
              data-testid={IDS.assigneeHint}
              className="animate-in fade-in zoom-in-75 text-xs font-medium text-destructive"
            >
              {t('products.header.assignHint')}
            </span>
          )}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <ProductReleaseButton product={product} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title={t('products.header.moreActions')}
                aria-label={t('products.header.moreActions')}
                data-testid={IDS.actionsMenu}
              >
                <MoreVertical />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-44">
              <DropdownMenuItem data-testid={IDS.pdfButton} onSelect={() => void handleDownloadPdf()}>
                <FileDown />
                {t('products.header.downloadPdf')}
              </DropdownMenuItem>
              {removal.canDelete ? (
                <DropdownMenuItem
                  variant="destructive"
                  data-testid={IDS.deleteButton}
                  disabled={removal.pending}
                  onSelect={() => void removal.requestDelete()}
                >
                  <Trash2 />
                  {t('products.delete.confirm')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  variant="destructive"
                  data-testid={IDS.cancelButton}
                  disabled={!removal.canCancel || removal.pending}
                  onSelect={() => void removal.requestCancel()}
                >
                  <Ban />
                  {t('products.cancel.confirm')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      <Separator />

      <Tabs value={tab} onValueChange={value => setTab(value as ProductTab)} className="flex-1 gap-3">
        <TabsList aria-label={t('products.header.tabs')}>
          <TabsTrigger value="basicInfo" data-testid={IDS.tabs.basicInfo} className="px-3 text-sm">
            <Package />
            {t('products.header.basicInfo')}
          </TabsTrigger>
          <TabsTrigger value="timeLogs" data-testid={IDS.tabs.timeLogs} className="px-3 text-sm">
            <Clock />
            {t('glossary.term.timeLogs')}
          </TabsTrigger>
          <TabsTrigger value="settings" data-testid={IDS.tabs.settings} className="px-3 text-sm">
            <SlidersHorizontal />
            {t('glossary.term.settings')}
          </TabsTrigger>
          <TabsTrigger value="files" data-testid={IDS.tabs.files} className="px-3 text-sm">
            <Paperclip />
            {t('files.title')}
          </TabsTrigger>
        </TabsList>


        <TabsContent value="basicInfo" className="flex flex-col gap-4">
          <ProductProductionBanner product={product} />
          <ProductBasicInfo
            order={order}
            product={product}
            orderFiles={orderFiles}
            fileIds={fileIds}
            shortages={shortages}
            onRequestApproval={() => setTab('files')}
          />

          {/* Quick time entry without leaving the spec; the full log is one
              click away. Pinned to the bottom of the column (mt-auto). */}
          {canLogTime && (
            <QuickTimeLog
              orderId={order.id}
              productId={product.id}
              onShowAll={() => setTab('timeLogs')}
              // Desktop only: a compact screen keeps the height for the spec,
              // and logs time on the Time logs tab.
              className="mt-auto hidden desktop:flex"
            />
          )}
        </TabsContent>

        {/* Inactive tabs unmount, so the per-product log query runs only while this tab is open. */}
        <TabsContent value="timeLogs">
          <ProductTimeLogs orderId={order.id} productId={product.id} disabled={!canLogTime} />
        </TabsContent>

        <TabsContent value="settings" className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">
            {t('products.settings.intro')}
          </p>
          <ProductSettingsSection
            order={order}
            product={product}
            effectiveProduct={effectiveProduct}
          />
        </TabsContent>

        <TabsContent value="files">
          <OrderFiles
            // A fresh tab per product, so the ticked files never carry over.
            key={product.id}
            orderId={order.id}
            product={product}
            files={orderFiles}
            productFileIds={productFileIds}
            shortages={shortages}
            customerEmail={order.customers?.email ?? null}
            locked={order.status === 'FINISHED' || order.status === 'BILLED'}
            onFileChanged={onOrderFilesChanged}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
