import { useMemo } from 'react'
import { useWording } from '../../i18n/useWording'
import { useTextileMovements } from '../../queries/textileStockQueries'
import { stockMovementFields } from '../../services/stockService'
import { MovementsView, type StockMovementEntry } from '../stock/MovementsView'
import { useTextileStockUi } from './useTextileStockUi'
import { describeFailure } from '../../lib/failureMessage'

export function TextileMovements() {
  const { t } = useWording()
  const {
    movementTypeFilter,
    setMovementTypeFilter,
    movementSearch,
    setMovementSearch,
  } = useTextileStockUi()

  const movementsQuery = useTextileMovements()

  const movements = useMemo<StockMovementEntry[]>(
    () =>
      (movementsQuery.data ?? []).map(entry => {
        const variant = entry.textile_variants
        const model = variant?.textile_models
        const labelParts = [
          [model?.textile_brands?.name, model?.name].filter(Boolean).join(' '),
          variant?.color,
          variant?.size,
        ].filter(Boolean)
        return {
          id: entry.id,
          created_at: entry.created_at,
          itemLabel: labelParts.join(' · '),
          ...stockMovementFields(entry, t),
          user_id: entry.user_id,
        }
      }),
    [movementsQuery.data, t],
  )

  return (
    <MovementsView
      movements={movements}
      isLoading={movementsQuery.isLoading}
      error={movementsQuery.isError ? describeFailure(movementsQuery.error, t('stock.movements.notLoaded')) : null}
      onRefresh={() => void movementsQuery.refetch()}
      itemColumnHeader={t('textileStock.variant.term')}
      searchPlaceholder={t('textileStock.searchMovements')}
      typeFilter={movementTypeFilter}
      onTypeFilterChange={setMovementTypeFilter}
      search={movementSearch}
      onSearchChange={setMovementSearch}
    />
  )
}
