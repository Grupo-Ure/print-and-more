import { useMemo } from 'react'
import { useWording } from '../../i18n/useWording'
import { useStampMovements } from '../../queries/stampStockQueries'
import { stockMovementFields } from '../../services/stockService'
import { MovementsView, type StockMovementEntry } from '../stock/MovementsView'
import { useStampStockUi } from './useStampStockUi'
import { describeFailure } from '../../lib/failureMessage'

export function StampMovements() {
  const { t } = useWording()
  const {
    movementTypeFilter,
    setMovementTypeFilter,
    movementSearch,
    setMovementSearch,
  } = useStampStockUi()

  const movementsQuery = useStampMovements()

  const movements = useMemo<StockMovementEntry[]>(
    () =>
      (movementsQuery.data ?? []).map(entry => ({
        id: entry.id,
        created_at: entry.created_at,
        itemLabel: entry.stamp_models?.name ?? '',
        ...stockMovementFields(entry, t),
        user_id: entry.user_id,
      })),
    [movementsQuery.data, t],
  )

  return (
    <MovementsView
      movements={movements}
      isLoading={movementsQuery.isLoading}
      error={movementsQuery.isError ? describeFailure(movementsQuery.error, t('stock.movements.notLoaded')) : null}
      onRefresh={() => void movementsQuery.refetch()}
      itemColumnHeader={t('glossary.term.model')}
      searchPlaceholder={t('stampStock.searchMovements')}
      typeFilter={movementTypeFilter}
      onTypeFilterChange={setMovementTypeFilter}
      search={movementSearch}
      onSearchChange={setMovementSearch}
    />
  )
}
