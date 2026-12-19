import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useWording } from '../../i18n/useWording'
import { useToast } from '../Toast'
import { useUpdateTextileVariant } from '../../queries/textileStockQueries'
import { NeutralChip, StockStatusBadge } from '../stock/StockBadge'
import { stockInputClass } from '../stock/stockShared'
import { TextileBreadcrumb, type BreadcrumbSegment } from './TextileBreadcrumb'
import { useTextileVariantDelete } from './useTextileVariantDelete'
import { availableStock, variantStatus } from './textileStockShared'
import type { VariantRow } from '../../services/textileMasterDataService'
import { failureMessage } from '../../lib/failureMessage'

type TextileVariantDetailProps = {
  variant: VariantRow
  /** Number of variants the model has (guards deleting the last one). */
  siblingCount: number
  breadcrumb: BreadcrumbSegment[]
  onBack: () => void
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 text-sm">
      <span className="w-32 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0">{children}</span>
    </div>
  )
}

/** Display-only view of one variant; changes go through Edit / Delete. */
export function TextileVariantDetail({ variant, siblingCount, breadcrumb, onBack }: TextileVariantDetailProps) {
  const { t } = useWording()
  const { showError } = useToast()
  const updateVariant = useUpdateTextileVariant()
  const deleteVariantFlow = useTextileVariantDelete()

  const [editing, setEditing] = useState(false)
  const [editColor, setEditColor] = useState('')
  const [editColorHex, setEditColorHex] = useState('')
  const [editSize, setEditSize] = useState('')
  const [editSamples, setEditSamples] = useState('0')
  const [editMinimum, setEditMinimum] = useState('0')
  const [editActive, setEditActive] = useState(true)

  const status = variantStatus(variant)

  const startEditing = (): void => {
    setEditColor(variant.color)
    setEditColorHex(variant.color_hex ?? '')
    setEditSize(variant.size)
    setEditSamples(String(variant.sample_stock))
    setEditMinimum(String(variant.min_stock ?? 0))
    setEditActive(variant.is_active)
    setEditing(true)
  }

  const saveEdits = (): void => {
    const colorValue = editColor.trim()
    const sizeValue = editSize.trim()
    if (!colorValue || !sizeValue) {
      showError(t('textileStock.variant.colorAndSizeRequired'))
      return
    }
    const minimumRaw = editMinimum.trim()
    const minimumValue = minimumRaw === '' ? 0 : parseInt(minimumRaw, 10)
    if (!Number.isInteger(minimumValue) || minimumValue < 0) {
      showError(t('stock.invalidMinimumStock'))
      return
    }
    const samplesRaw = editSamples.trim()
    const samplesValue = samplesRaw === '' ? 0 : parseInt(samplesRaw, 10)
    if (!Number.isInteger(samplesValue) || samplesValue < 0 || samplesValue > variant.stock) {
      showError(t('textileStock.variant.samplesOutOfRange'))
      return
    }
    updateVariant.mutate(
      {
        variantId: variant.id,
        patch: {
          color: colorValue,
          color_hex: editColorHex.trim() || null,
          size: sizeValue,
          sample_stock: samplesValue,
          min_stock: minimumValue,
          is_active: editActive,
        },
      },
      {
        onSuccess: () => setEditing(false),
        onError: error => showError(failureMessage(error, t('textileStock.variant.notSaved'))),
      },
    )
  }

  const deleteVariant = async (): Promise<void> => {
    const deleted = await deleteVariantFlow(variant, siblingCount)
    if (deleted) onBack()
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft />
          {t('glossary.term.model')}
        </Button>
        <TextileBreadcrumb segments={breadcrumb} />
      </div>

      {!editing && (
        <div className="max-w-xl">
          {/* Header row: title + status chips left, the view's actions right. */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h3 className="m-0 font-semibold">
              {variant.color} / {variant.size}
            </h3>
            <StockStatusBadge status={status} />
            {!variant.is_active && <NeutralChip label={t('textileStock.inactive')} />}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={startEditing}>
                <Pencil />
                {t('shared.action.edit')}
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={() => void deleteVariant()}>
                <Trash2 />
                {t('shared.action.delete')}
              </Button>
            </div>
          </div>
          <div className="grid gap-1.5">
            <DetailRow label={t('stock.field.color')}>
              <span className="inline-flex items-center gap-1.5">
                {variant.color_hex && (
                  <span
                    className="inline-block h-3.5 w-3.5 rounded-full border border-border"
                    style={{ backgroundColor: variant.color_hex }}
                  />
                )}
                {variant.color}
                {variant.color_hex && <span className="text-muted-foreground">({variant.color_hex})</span>}
              </span>
            </DetailRow>
            <DetailRow label={t('stock.field.size')}>{variant.size}</DetailRow>
            <DetailRow label={t('productForms.field.material')}>{variant.material || '—'}</DetailRow>
            <DetailRow label={t('textileStock.variant.stockTotal')}>{variant.stock ?? 0}</DetailRow>
            <DetailRow label={t('textileStock.samples')}>{variant.sample_stock}</DetailRow>
            <DetailRow label={t('textileStock.variant.available')}>{availableStock(variant)}</DetailRow>
            <DetailRow label={t('stock.field.minStock')}>{variant.min_stock ?? 0}</DetailRow>
          </div>
        </div>
      )}

      {editing && (
        <div className="max-w-xl rounded-lg border border-border p-3">
          <h3 className="mt-0 text-sm font-semibold">{t('textileStock.variant.edit')}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] items-end gap-2">
            <input
              className={stockInputClass}
              value={editColor}
              onChange={event => setEditColor(event.target.value)}
              placeholder={t('stock.field.color')}
            />
            <input
              type="color"
              value={editColorHex || '#000000'}
              onChange={event => setEditColorHex(event.target.value)}
              className="h-8 w-11 cursor-pointer rounded-lg border border-input bg-background p-0.5"
              aria-label={t('textileStock.colorPicker')}
            />
            <input
              className={stockInputClass}
              value={editSize}
              onChange={event => setEditSize(event.target.value)}
              placeholder={t('stock.field.size')}
            />
            <label className="flex flex-col gap-0.5 text-xs text-muted-foreground">
              {t('textileStock.samples')}
              <input
                type="number"
                className={cn(stockInputClass, 'text-sm text-foreground')}
                min={0}
                max={variant.stock}
                value={editSamples}
                onChange={event => setEditSamples(event.target.value)}
                aria-label={t('stock.sampleStock')}
              />
            </label>
            <label className="flex flex-col gap-0.5 text-xs text-muted-foreground">
              {t('stock.field.minStock')}
              <input
                type="number"
                className={cn(stockInputClass, 'text-sm text-foreground')}
                min={0}
                value={editMinimum}
                onChange={event => setEditMinimum(event.target.value)}
                aria-label={t('stock.minimumStock')}
              />
            </label>
            <label className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={editActive}
                onChange={event => setEditActive(event.target.checked)}
              />
              {t('textileStock.active')}
            </label>
            <div className="flex gap-2">
              <Button type="button" onClick={saveEdits}>
                {t('shared.action.save')}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                {t('shared.action.cancel')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
