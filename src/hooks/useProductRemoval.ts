import { useConfirm } from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { shortProductNumber } from '../lib/productShared'
import { useNewestApprovalRequest, useWithdrawApprovalRequest } from '../queries/approvalQueries'
import { useCancelProduct, useDeleteProduct } from '../queries/productQueries'
import type { LoadedProduct } from '../types/product'
import { useWording } from '../i18n/useWording'
import { failureMessage } from '../lib/failureMessage'

export type ProductRemoval = {
  /** A product still in setup is deleted outright. */
  canDelete: boolean
  /** Past setup a product is cancelled instead (kept for history) — never once in production or done; a waiting product's request is withdrawn first. */
  canCancel: boolean
  pending: boolean
  /** Confirms with the user, then permanently deletes the product. */
  requestDelete: () => Promise<void>
  /** Confirms with the user, then cancels the product. */
  requestCancel: () => Promise<void>
}

/**
 * Removing a product from its order: delete while still in setup, cancel
 * afterwards. Shared by the product header buttons and the product list's
 * context menu so both apply the same rules. `product` may be null while the
 * detail view has nothing loaded; the actions are then no-ops.
 *
 * Either removal can leave an invoice order with only done products, in which
 * case the database finishes the order in the same write
 * (`fn_finish_order_if_done`).
 *
 * A product awaiting the customer's approval is cancelled like any other past
 * setup, but its open request is withdrawn first — the customer is told the
 * link no longer works, and no request is left open on a cancelled product.
 */
export function useProductRemoval(product: LoadedProduct | null): ProductRemoval {
  const { t } = useWording()
  const cancelProduct = useCancelProduct()
  const deleteProduct = useDeleteProduct()
  const withdrawRequest = useWithdrawApprovalRequest()
  const newestRequest = useNewestApprovalRequest(product?.id ?? null)
  const confirm = useConfirm()
  const { showError } = useToast()

  const canDelete = product?.status === 'IN_SETUP'
  const canCancel =
    product != null &&
    !product.is_cancelled &&
    product.status !== 'IN_PRODUCTION' &&
    product.status !== 'DONE'

  const requestCancel = async (): Promise<void> => {
    if (!product) return
    // A waiting product always has its open round as the newest one.
    const openRequest =
      product.status === 'AWAITING_APPROVAL' && newestRequest?.status === 'PENDING' ? newestRequest : null
    const productNumber = shortProductNumber(product.product_number)
    const confirmed = await confirm({
      title: t('products.cancel.title'),
      description: !openRequest
        ? productNumber
        : openRequest.mailed
          ? t('products.cancel.withdrawsMailedRequest', { product: productNumber })
          : t('products.cancel.withdrawsRequest', { product: productNumber }),
      confirmLabel: t('products.cancel.confirm'),
      destructive: true,
    })
    if (!confirmed) return
    if (openRequest) {
      try {
        await withdrawRequest.mutateAsync({
          requestId: openRequest.id,
          orderId: product.order_id,
          productId: product.id,
        })
      } catch (error) {
        showError(failureMessage(error, t('products.cancel.withdrawFailed')))
        return
      }
    }
    try {
      await cancelProduct.mutateAsync({ id: product.id, orderId: product.order_id })
    } catch (error) {
      showError(failureMessage(error, t('products.cancel.failed')))
    }
  }

  const requestDelete = async (): Promise<void> => {
    if (!product) return
    const confirmed = await confirm({
      title: t('products.delete.title'),
      description: shortProductNumber(product.product_number),
      confirmLabel: t('products.delete.confirm'),
      destructive: true,
    })
    if (!confirmed) return
    try {
      await deleteProduct.mutateAsync({ id: product.id, orderId: product.order_id })
    } catch (error) {
      showError(failureMessage(error, t('products.delete.failed')))
    }
  }

  return {
    canDelete,
    canCancel,
    pending: cancelProduct.isPending || deleteProduct.isPending || withdrawRequest.isPending,
    requestDelete,
    requestCancel,
  }
}
