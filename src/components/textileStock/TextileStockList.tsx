import { useMemo, useState } from 'react'
import { Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useToast } from '../Toast'
import {
  useAllTextileVariants,
  useBookTextileStock,
  useSaveTextileMinimumStock,
  useSaveTextileSampleStock,
  useTextileReorderList,
  type TextileReorderRow,
} from '../../queries/textileStockQueries'
import { isStockWarning, stockInputClass } from '../stock/stockShared'
import { BookingField } from '../stock/BookingField'
import { MinimumStockField } from '../stock/MinimumStockField'
import { ReorderListDialog } from '../stock/ReorderListDialog'
import { SampleStockField } from '../stock/SampleStockField'
import { StockHistoryDialog } from '../stock/StockHistoryDialog'
import { StockStatusBadge } from '../stock/StockBadge'
import { StockTable, type StockColumn } from '../stock/StockTable'
import { StockToolbar } from '../stock/StockToolbar'
import { useStockBooking } from '../stock/useStockBooking'
import { TextileMovements } from './TextileMovements'
import { useTextileStockUi, type StockSortKey } from './useTextileStockUi'
import { availableStock, brandFromVariant, modelNameFromVariant, variantStatus } from './textileStockShared'
import type { VariantWithDetails } from '../../services/textileMasterDataService'
import { TEST_IDS } from '@e2e/support/testIds'
import { describeFailure, failureMessage } from '../../lib/failureMessage'

const IDS = TEST_IDS.textileStock

const REORDER_COLUMNS: StockColumn<TextileReorderRow>[] = [
  { key: 'brand', header: 'Brand', render: row => brandFromVariant(row) || '—' },
  {
    key: 'model',
    header: 'Model',
    render: row => modelNameFromVariant(row),
    cellClassName: 'font-semibold',
  },
  { key: 'color', header: 'Colour', render: row => row.color || '—' },
  { key: 'size', header: 'Size', render: row => row.size || '—' },
  { key: 'stock', header: 'Stock', align: 'right', render: row => availableStock(row) },
  { key: 'open', header: 'Open', align: 'right', render: row => row.openQuantity },
  { key: 'min_stock', header: 'Min. stock', align: 'right', render: row => row.min_stock ?? 0 },
  {
    key: 'order',
    header: 'Order qty',
    align: 'right',
    render: row => row.orderQuantity,
    cellClassName: 'font-semibold text-red-600',
  },
]

type TextileStockListProps = {
  /** Opens the master-data subpage ("Manage brands and models"). */
  onOpenMasterData: () => void
}

/**
 * The textile stock page: every variant across all brands with filters,
 * sorting and booking; the reorder list and the movement history open as
 * dialogs. Master data lives on its own subpage behind the cog button.
 */
export function TextileStockList({ onOpenMasterData }: TextileStockListProps) {
  const { showError } = useToast()
  const {
    stockSearch,
    setStockSearch,
    stockBrandFilter,
    setStockBrandFilter,
    filterWithSamples,
    setFilterWithSamples,
    stockSorting,
    toggleStockSort,
  } = useTextileStockUi()

  const [reorderOpen, setReorderOpen] = useState(false)

  const variantsQuery = useAllTextileVariants()
  // Only fetched while the reorder dialog is open.
  const reorderQuery = useTextileReorderList(reorderOpen)
  const bookStock = useBookTextileStock()
  const saveMinimumStock = useSaveTextileMinimumStock()
  const saveSampleStock = useSaveTextileSampleStock()

  const booking = useStockBooking(async ({ itemId, quantity, type }) => {
    try {
      await bookStock.mutateAsync({ variantId: itemId, quantity, type })
    } catch (error) {
      showError(failureMessage(error, 'The booking could not be saved.'))
      throw error
    }
  })

  const brandOptions = useMemo(() => {
    const names = new Set<string>()
    for (const variant of variantsQuery.data ?? []) {
      const brand = brandFromVariant(variant)
      if (brand) names.add(brand)
    }
    return [...names].sort((first, second) => first.localeCompare(second, 'de'))
  }, [variantsQuery.data])

  const filteredVariants = useMemo(() => {
    let list = (variantsQuery.data ?? []).slice()
    if (stockBrandFilter !== 'ALL') {
      list = list.filter(variant => brandFromVariant(variant) === stockBrandFilter)
    }
    if (filterWithSamples) list = list.filter(variant => variant.sample_stock > 0)
    const searchQuery = stockSearch.trim().toLowerCase()
    if (searchQuery) {
      list = list.filter(variant => {
        const brandName = brandFromVariant(variant).toLowerCase()
        const modelName = modelNameFromVariant(variant).toLowerCase()
        const colorValue = String(variant.color ?? '').toLowerCase()
        const sizeValue = String(variant.size ?? '').toLowerCase()
        return (
          brandName.includes(searchQuery) ||
          modelName.includes(searchQuery) ||
          colorValue.includes(searchQuery) ||
          sizeValue.includes(searchQuery)
        )
      })
    }
    // Base order: alphabetical brand › model › colour › size — a lookup
    // table, consistent with the stamp page. Shortages are surfaced by the
    // red row tint and the reorder list, not by ranking rows.
    list.sort(
      (first, second) =>
        brandFromVariant(first).localeCompare(brandFromVariant(second)) ||
        modelNameFromVariant(first).localeCompare(modelNameFromVariant(second)) ||
        String(first.color ?? '').localeCompare(String(second.color ?? '')) ||
        String(first.size ?? '').localeCompare(String(second.size ?? '')),
    )
    return list
  }, [variantsQuery.data, stockBrandFilter, stockSearch, filterWithSamples])

  const reorderRows = useMemo(() => reorderQuery.data ?? [], [reorderQuery.data])

  const clipboardText = useMemo(() => {
    const header = 'Brand | Model | Colour | Size | Stock | Open | Min. Stock | Order qty'
    const body = reorderRows
      .map(row =>
        [
          brandFromVariant(row),
          modelNameFromVariant(row),
          row.color ?? '',
          row.size ?? '',
          availableStock(row),
          row.openQuantity,
          row.min_stock ?? 0,
          row.orderQuantity,
        ].join(' | '),
      )
      .join('\n')
    return body ? `${header}\n${body}` : header
  }, [reorderRows])

  const columns: StockColumn<VariantWithDetails>[] = [
    {
      key: 'brand',
      header: 'Brand',
      sortValue: brandFromVariant,
      render: brandFromVariant,
    },
    {
      key: 'model',
      header: 'Model',
      sortValue: modelNameFromVariant,
      render: modelNameFromVariant,
      cellClassName: 'font-semibold',
    },
    {
      key: 'color',
      header: 'Colour',
      sortValue: variant => variant.color,
      render: variant => variant.color,
    },
    {
      key: 'size',
      header: 'Size',
      sortValue: variant => variant.size,
      render: variant => variant.size,
    },
    {
      key: 'sample',
      header: 'Samples',
      align: 'right',
      sortValue: variant => variant.sample_stock,
      render: variant => (
        <SampleStockField
          currentSampleStock={variant.sample_stock}
          stock={variant.stock}
          onSave={sampleStock =>
            saveSampleStock.mutate(
              { variantId: variant.id, sampleStock },
              { onError: error => showError(failureMessage(error, 'Samples could not be saved')) },
            )
          }
        />
      ),
    },
    {
      // Available (stock − samples): what bookings and releases may consume.
      key: 'stock',
      header: 'Stock',
      align: 'right',
      sortValue: availableStock,
      render: row => (
        <span data-testid={TEST_IDS.stock.table.rowStock} data-stock={availableStock(row)}>
          {availableStock(row)}
        </span>
      ),
    },
    {
      key: 'min_stock',
      header: 'Min. stock',
      align: 'right',
      sortValue: variant => variant.min_stock ?? 0,
      render: variant => (
        <MinimumStockField
          currentMinimum={variant.min_stock}
          onSave={minimumStock =>
            saveMinimumStock.mutate(
              { variantId: variant.id, minimumStock },
              { onError: error => showError(failureMessage(error, 'Min. stock could not be saved')) },
            )
          }
        />
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: variant => variantStatus(variant).rank,
      render: variant => <StockStatusBadge status={variantStatus(variant)} />,
    },
    {
      key: 'booking',
      header: 'Update stock',
      render: variant => <BookingField item={variant} booking={booking} />,
    },
  ]

  return (
    <div>
      <StockToolbar>
        <input
          type="search"
          placeholder="Brand, model, colour, size…"
          data-testid={IDS.search}
          value={stockSearch}
          onChange={event => setStockSearch(event.target.value)}
          className={cn(stockInputClass, 'min-w-55 max-w-80')}
          aria-label="Search stock"
        />
        <Select value={stockBrandFilter} onValueChange={setStockBrandFilter}>
          <SelectTrigger className="w-auto" aria-label="Filter brand" data-testid={IDS.brandFilter}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All brands</SelectItem>
            {brandOptions.map(brandName => (
              <SelectItem key={brandName} value={brandName}>
                {brandName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            data-testid={IDS.withSamples}
            checked={filterWithSamples}
            onChange={event => setFilterWithSamples(event.target.checked)}
          />
          With samples
        </label>
        <Button type="button" variant="outline" data-testid={IDS.reorder} onClick={() => setReorderOpen(true)}>
          Reorder list
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <StockHistoryDialog title="Stock movements">
            <TextileMovements />
          </StockHistoryDialog>
          <Button type="button" variant="outline" data-testid={IDS.masterData} onClick={onOpenMasterData}>
            <Settings />
            Manage brands and models
          </Button>
        </div>
      </StockToolbar>

      {variantsQuery.isError && (
        <p className="mb-2 text-sm text-destructive">{describeFailure(variantsQuery.error, 'The stock list could not be loaded.')}</p>
      )}

      <StockTable<VariantWithDetails, StockSortKey>
        columns={columns}
        rows={filteredVariants}
        rowKey={variant => variant.id}
        sorting={stockSorting}
        onToggleSort={toggleStockSort}
        rowClassName={variant =>
          // Same red tint as the shortage rows on the orders page.
          isStockWarning(variantStatus(variant)) ? 'bg-red-500/10 hover:bg-red-500/15' : undefined
        }
        emptyMessage={variantsQuery.isLoading ? 'Loading…' : 'No variants match the current filters.'}
      />

      <ReorderListDialog
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        rows={reorderRows}
        isLoading={reorderQuery.isLoading}
        error={reorderQuery.isError ? describeFailure(reorderQuery.error, 'The reorder list could not be loaded.') : null}
        columns={REORDER_COLUMNS}
        rowKey={row => row.id}
        clipboardText={clipboardText}
      />
    </div>
  )
}
