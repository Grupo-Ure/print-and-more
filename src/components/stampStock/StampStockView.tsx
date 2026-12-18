import { useMemo, useState } from 'react'
import type { TFunction } from 'i18next'
import { Archive, ArchiveRestore, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useToast } from '../Toast'
import { useConfirm } from '../ConfirmDialog'
import { glossaryLabel } from '../../i18n/glossary'
import { useWording } from '../../i18n/useWording'
import { REFILL_INK_COLORS } from '../../types/stamp'
import {
  useBookStampStock,
  useSaveStampMinimumStock,
  useStampMasterData,
  useStampReorderList,
  useUpdateStampModel,
} from '../../queries/stampStockQueries'
import { BookingField } from '../stock/BookingField'
import { MinimumStockField } from '../stock/MinimumStockField'
import { ReorderListDialog } from '../stock/ReorderListDialog'
import { StockHistoryDialog } from '../stock/StockHistoryDialog'
import { StockStatusBadge } from '../stock/StockBadge'
import { StockTable, type StockColumn } from '../stock/StockTable'
import { StockToolbar } from '../stock/StockToolbar'
import { isStockWarning, stockInputClass } from '../stock/stockShared'
import { useStockBooking } from '../stock/useStockBooking'
import { StampModelDialog } from './StampModelDialog'
import { StampMovements } from './StampMovements'
import { useStampStockUi, type OverviewSortKey } from './useStampStockUi'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.stampStock
import {
  STAMP_TYPES,
  colorLabel,
  formatNetRetailPrice,
  statusInfo,
  typeLabel,
  type OrderListRow,
  type StampModelRow,
} from './stampStockShared'
import { describeFailure, failureMessage } from '../../lib/failureMessage'

const reorderColumns = (t: TFunction): StockColumn<OrderListRow>[] => [
  { key: 'name', header: t('shared.field.name'), render: row => row.name, cellClassName: 'font-semibold' },
  {
    key: 'article_number',
    header: t('stock.field.articleNumber'),
    render: row => row.article_number ?? '—',
    cellClassName: 'text-muted-foreground',
  },
  { key: 'type', header: t('stampStock.field.type'), render: row => typeLabel(t, row.type) },
  { key: 'color', header: t('stock.field.color'), render: row => colorLabel(t, row.color) },
  { key: 'stock', header: t('glossary.term.stock'), align: 'right', render: row => row.stock },
  { key: 'open', header: t('stampStock.reorder.openOrders'), align: 'right', render: row => row.openQuantity },
  { key: 'min_stock', header: t('stock.field.minStock'), align: 'right', render: row => row.min_stock },
  {
    key: 'order',
    header: t('stock.field.orderQuantity'),
    align: 'right',
    render: row => row.orderQuantity,
    cellClassName: 'font-semibold text-red-600',
  },
]

/**
 * The single stamp stock table: booking + status (former Overview), master
 * data (create/edit/deactivate models), with the reorder list and the
 * movement history in dialogs.
 */
export function StampStockView() {
  const { t, language } = useWording()
  const { showError } = useToast()
  const confirm = useConfirm()
  const {
    overviewSearch,
    setOverviewSearch,
    filterType,
    setFilterType,
    filterColor,
    setFilterColor,
    overviewSorting: sorting,
    toggleOverviewSort: toggleSort,
  } = useStampStockUi()

  const [showInactive, setShowInactive] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<StampModelRow | null>(null)
  const [reorderOpen, setReorderOpen] = useState(false)

  const modelsQuery = useStampMasterData()
  // Only fetched while the reorder dialog is open.
  const reorderQuery = useStampReorderList(reorderOpen)
  const bookStock = useBookStampStock()
  const saveMinimumStock = useSaveStampMinimumStock()
  const updateModel = useUpdateStampModel()

  const booking = useStockBooking(async ({ itemId, quantity, type }) => {
    try {
      await bookStock.mutateAsync({ modelId: itemId, quantity, type })
    } catch (error) {
      showError(failureMessage(error, t('stock.booking.failed')))
      throw error
    }
  })

  const openCreate = (): void => {
    setEditTarget(null)
    setDialogOpen(true)
  }
  const openEdit = (model: StampModelRow): void => {
    setEditTarget(model)
    setDialogOpen(true)
  }

  const toggleActive = async (model: StampModelRow): Promise<void> => {
    if (model.is_active) {
      const confirmed = await confirm({
        title: t('stampStock.deactivate.title', { name: model.name }),
        description: t('stampStock.deactivate.text'),
        confirmLabel: t('stampStock.deactivate.action'),
        destructive: true,
      })
      if (!confirmed) return
    }
    updateModel.mutate(
      { modelId: model.id, patch: { is_active: !model.is_active } },
      { onError: error => showError(failureMessage(error, t('stampStock.modelNotUpdated'))) },
    )
  }

  const filteredModels = useMemo(() => {
    let list = (modelsQuery.data ?? []).slice()
    if (!showInactive) list = list.filter(model => model.is_active)
    if (filterType !== 'ALL') list = list.filter(model => model.type === filterType)
    if (filterColor !== 'ALL' && (filterType === 'TRODAT_PAD' || filterType === 'INK_PAD_PRODUCT')) {
      list = list.filter(model => model.color === filterColor)
    }
    const searchQuery = overviewSearch.trim().toLowerCase()
    if (searchQuery) {
      list = list.filter(model => {
        const name = String(model.name ?? '').toLowerCase()
        const articleNumber = String(model.article_number ?? '').toLowerCase()
        return name.includes(searchQuery) || articleNumber.includes(searchQuery)
      })
    }
    // Base order: alphabetical by name — this is a lookup table. Shortages are
    // surfaced by the red row tint and the reorder list, not by ranking rows.
    list.sort((firstModel, secondModel) => firstModel.name.localeCompare(secondModel.name))
    return list
  }, [modelsQuery.data, showInactive, filterType, filterColor, overviewSearch])

  const reorderRows = useMemo(() => reorderQuery.data ?? [], [reorderQuery.data])

  const clipboardText = useMemo(() => {
    const header = t('stampStock.reorder.copyHeader')
    const body = reorderRows
      .map(row => `${row.article_number ?? '—'} | ${row.name} | ${colorLabel(t, row.color)} | ${row.orderQuantity}`)
      .join('\n')
    return body ? `${header}\n${body}` : header
  }, [reorderRows, t])

  const columns: StockColumn<StampModelRow>[] = [
    {
      key: 'name',
      header: t('shared.field.name'),
      sortValue: model => model.name,
      render: model => (
        <span className={model.is_active ? undefined : 'opacity-50'}>{model.name}</span>
      ),
      cellClassName: 'font-semibold',
    },
    {
      key: 'article_number',
      header: t('stampStock.field.articleNumberShort'),
      sortValue: model => model.article_number ?? '',
      render: model => model.article_number ?? '—',
      cellClassName: 'text-muted-foreground',
    },
    {
      key: 'type',
      header: t('stampStock.field.type'),
      sortValue: model => model.type,
      render: model => typeLabel(t, model.type),
    },
    {
      key: 'color',
      header: t('stock.field.color'),
      sortValue: model => model.color ?? '',
      render: model => colorLabel(t, model.color),
    },
    {
      key: 'print_area',
      header: t('stampStock.field.printArea'),
      sortValue: model => model.print_area ?? '',
      render: model => model.print_area ?? '',
      cellClassName: 'text-muted-foreground',
    },
    {
      key: 'stock',
      header: t('glossary.term.stock'),
      align: 'right',
      sortValue: model => model.stock ?? 0,
      render: model => (
        <span data-testid={TEST_IDS.stock.table.rowStock} data-stock={model.stock ?? 0}>
          {model.stock ?? 0}
        </span>
      ),
    },
    {
      key: 'min_stock',
      header: t('stock.field.minStock'),
      align: 'right',
      sortValue: model => model.min_stock ?? 0,
      render: model => (
        <MinimumStockField
          currentMinimum={model.min_stock}
          onSave={minimumStock =>
            saveMinimumStock.mutate(
              { modelId: model.id, minimumStock },
              { onError: error => showError(failureMessage(error, t('stampStock.minStockNotSaved'))) },
            )
          }
        />
      ),
    },
    {
      key: 'net_price',
      header: t('stampStock.field.netPrice'),
      align: 'right',
      sortValue: model => model.net_price ?? 0,
      render: model => formatNetRetailPrice(model.net_price, language),
    },
    {
      key: 'status',
      header: t('stock.field.status'),
      sortValue: model => statusInfo(model).rank,
      render: model => <StockStatusBadge status={statusInfo(model)} />,
    },
    {
      key: 'booking',
      header: t('stock.field.booking'),
      render: model => <BookingField item={model} booking={booking} />,
    },
    {
      key: 'actions',
      header: '',
      render: model => (
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-blue-600 hover:bg-transparent hover:text-blue-800"
            title={t('shared.action.edit')}
            aria-label={t('stock.editNamed', { name: model.name })}
            data-testid={IDS.rowEdit}
            onClick={() => openEdit(model)}
          >
            <Pencil />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            title={t(model.is_active ? 'stampStock.deactivate.action' : 'stampStock.activate')}
            aria-label={t(model.is_active ? 'stampStock.deactivate.named' : 'stampStock.activateNamed', { name: model.name })}
            data-testid={IDS.rowToggleActive}
            data-active={model.is_active ? 'true' : 'false'}
            onClick={() => void toggleActive(model)}
            disabled={updateModel.isPending}
          >
            {model.is_active ? <Archive /> : <ArchiveRestore />}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <StockToolbar>
        <Button type="button" data-testid={IDS.newModel} onClick={openCreate}>
          {t('stampStock.newModel')}
        </Button>
        <input
          type="search"
          placeholder={t('stampStock.searchPlaceholder')}
          data-testid={IDS.search}
          value={overviewSearch}
          onChange={event => setOverviewSearch(event.target.value)}
          aria-label={t('stampStock.search')}
          className={cn(stockInputClass, 'min-w-55 max-w-80')}
        />
        <Select
          value={filterType}
          onValueChange={selectedValue => {
            setFilterType(selectedValue)
            if (selectedValue !== 'TRODAT_PAD' && selectedValue !== 'INK_PAD_PRODUCT') setFilterColor('ALL')
          }}
        >
          <SelectTrigger className="w-auto max-w-65" aria-label={t('stampStock.filterType')} data-testid={IDS.typeFilter}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t('stampStock.allTypes')}</SelectItem>
            {STAMP_TYPES.map(type => (
              <SelectItem key={type} value={type}>
                {typeLabel(t, type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {(filterType === 'TRODAT_PAD' || filterType === 'INK_PAD_PRODUCT') && (
          <select
            value={filterColor}
            onChange={event => setFilterColor(event.target.value)}
            className={cn(stockInputClass, 'max-w-50')}
            aria-label={t('stampStock.filterColor')}
            data-testid={IDS.colourFilter}
          >
            <option value="ALL">{t('stampStock.allColors')}</option>
            {REFILL_INK_COLORS.map(colorCode => (
              <option key={colorCode} value={colorCode}>
                {glossaryLabel(t, 'stampColor', colorCode)}
              </option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            data-testid={IDS.showInactive}
            checked={showInactive}
            onChange={event => setShowInactive(event.target.checked)}
          />
          {t('stampStock.showInactive')}
        </label>
        <Button type="button" variant="outline" data-testid={IDS.reorder} onClick={() => setReorderOpen(true)}>
          {t('stock.reorder.title')}
        </Button>
        <div className="ml-auto">
          <StockHistoryDialog title={t('stock.movements.title')}>
            <StampMovements />
          </StockHistoryDialog>
        </div>
      </StockToolbar>

      {modelsQuery.isError && (
        <p className="mb-2 text-sm text-destructive">{describeFailure(modelsQuery.error, t('stock.listNotLoaded'))}</p>
      )}

      <StockTable<StampModelRow, OverviewSortKey>
        columns={columns}
        rows={filteredModels}
        rowKey={model => model.id}
        sorting={sorting}
        onToggleSort={toggleSort}
        rowClassName={model =>
          // Same red tint as the shortage rows on the orders page.
          model.is_active && isStockWarning(statusInfo(model))
            ? 'bg-red-500/10 hover:bg-red-500/15'
            : undefined
        }
        emptyMessage={t(modelsQuery.isLoading ? 'shared.loading' : 'stampStock.noMatch')}
      />

      <ReorderListDialog
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        rows={reorderRows}
        isLoading={reorderQuery.isLoading}
        error={reorderQuery.isError ? describeFailure(reorderQuery.error, t('stock.reorder.notLoaded')) : null}
        columns={reorderColumns(t)}
        rowKey={row => row.id}
        clipboardText={clipboardText}
      />

      <StampModelDialog open={dialogOpen} onOpenChange={setDialogOpen} model={editTarget} />
    </div>
  )
}
