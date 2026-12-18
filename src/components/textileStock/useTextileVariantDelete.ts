import { useWording } from '../../i18n/useWording'
import { useConfirm } from '../ConfirmDialog'
import { useToast } from '../Toast'
import { textileMasterDataService, type VariantRow } from '../../services/textileMasterDataService'
import { useDeleteTextileVariant } from '../../queries/textileStockQueries'
import { failureMessage } from '../../lib/failureMessage'

/**
 * Confirmed variant deletion, shared by the variant table and the detail view.
 * Refuses to delete the last variant (every model keeps ≥ 1) and variants
 * referenced by products; a variant with stock history (a booking or a
 * deduction) is refused by the database, since its entries are a record.
 * Resolves true when the variant is gone.
 */
export function useTextileVariantDelete() {
  const { t } = useWording()
  const confirm = useConfirm()
  const { showError } = useToast()
  const deleteVariant = useDeleteTextileVariant()

  return async (variant: VariantRow, siblingCount: number): Promise<boolean> => {
    if (siblingCount <= 1) {
      showError(t('textileStock.variant.lastOne'))
      return false
    }
    const confirmed = await confirm({
      title: t('textileStock.variant.deleteTitle', { color: variant.color, size: variant.size }),
      description: t('textileStock.variant.deleteText'),
      confirmLabel: t('shared.action.delete'),
      destructive: true,
    })
    if (!confirmed) return false
    const usedBy = await textileMasterDataService.getProductsUsingVariant(variant.id)
    if (usedBy.length > 0) {
      showError(t('textileStock.variant.inUse'))
      return false
    }
    try {
      await deleteVariant.mutateAsync(variant.id)
      return true
    } catch (error) {
      showError(failureMessage(error, t('textileStock.variant.notDeleted')))
      return false
    }
  }
}
