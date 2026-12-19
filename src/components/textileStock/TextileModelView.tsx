import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { useWording } from '../../i18n/useWording'
import { useToast } from '../Toast'
import { useTextileVariantsByModel, useUpdateTextileModel } from '../../queries/textileStockQueries'
import { stockInputClass } from '../stock/stockShared'
import { TextileBreadcrumb, type BreadcrumbSegment } from './TextileBreadcrumb'
import { TextileCreatorDialog } from './TextileCreatorDialog'
import { useTextileStockUi } from './useTextileStockUi'
import { useTextileVariantDelete } from './useTextileVariantDelete'
import type { TextileModelRow } from '../../services/textileMasterDataService'
import { failureMessage } from '../../lib/failureMessage'

type EditableFieldProps = {
  label: string
  /** Names the pencil: "Edit name". */
  editLabel: string
  value: string | null
  onSave: (value: string | null) => void
  required?: boolean
}

/** Read-only value with a pencil that switches to an in-place input. */
function EditableField({ label, editLabel, value, onSave, required = false }: EditableFieldProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const save = (): void => {
    const trimmed = draft.trim()
    if (required && !trimmed) {
      setEditing(false)
      return
    }
    setEditing(false)
    if ((trimmed || null) !== value) onSave(trimmed || null)
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}:</span>
      {editing ? (
        <input
          className={cn(stockInputClass, 'h-6 min-w-0 flex-1 px-1')}
          value={draft}
          onChange={event => setDraft(event.target.value)}
          onBlur={save}
          onKeyDown={event => {
            if (event.key === 'Enter') save()
            if (event.key === 'Escape') setEditing(false)
          }}
          aria-label={label}
          autoFocus
        />
      ) : (
        <>
          <span className="truncate">{value || '—'}</span>
          <button
            type="button"
            onClick={() => {
              setDraft(value ?? '')
              setEditing(true)
            }}
            className="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
            title={editLabel}
            aria-label={editLabel}
          >
            <Pencil className="size-3" />
          </button>
        </>
      )}
    </div>
  )
}

type TextileModelViewProps = {
  model: TextileModelRow
  breadcrumb: BreadcrumbSegment[]
  onBack: () => void
}

/**
 * Detail view of one model: always-visible master data (per-field in-place
 * editing) with the model's variant table underneath. Master data only —
 * stock operations live on the Stock tab; variant creation is a dialog.
 */
export function TextileModelView({ model, breadcrumb, onBack }: TextileModelViewProps) {
  const { t } = useWording()
  const { showError } = useToast()
  const { setVariantIdForDetail } = useTextileStockUi()
  const variantsQuery = useTextileVariantsByModel(model.id)
  const updateModel = useUpdateTextileModel()
  const deleteVariantFlow = useTextileVariantDelete()

  const [creatorOpen, setCreatorOpen] = useState(false)

  const variants = variantsQuery.data ?? []

  const saveField = (patch: Partial<TextileModelRow>): void => {
    updateModel.mutate(
      { modelId: model.id, patch },
      { onError: error => showError(failureMessage(error, t('textileStock.model.notSaved'))) },
    )
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft />
          {t('textileStock.model.list')}
        </Button>
        <TextileBreadcrumb segments={breadcrumb} />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-1.5 rounded-lg border border-border p-3 desktop:grid-cols-2">
        <EditableField
          label={t('shared.field.name')}
          editLabel={t('textileStock.model.editName')}
          value={model.name}
          required
          onSave={value => saveField({ name: value ?? model.name })}
        />
        <EditableField
          label={t('stock.field.articleNumber')}
          editLabel={t('textileStock.model.editArticleNumber')}
          value={model.article_number}
          onSave={value => saveField({ article_number: value })}
        />
        <EditableField
          label={t('textileStock.description')}
          editLabel={t('textileStock.model.editDescription')}
          value={model.description}
          onSave={value => saveField({ description: value })}
        />
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={model.is_active}
            onChange={event => saveField({ is_active: event.target.checked })}
          />
          {t('textileStock.active')}
        </label>
      </div>

      <div className="mb-2.5">
        <Button type="button" onClick={() => setCreatorOpen(true)}>
          {t('textileStock.variant.add')}
        </Button>
      </div>

      {variantsQuery.isLoading && <p className="text-sm text-muted-foreground">{t('shared.loading')}</p>}
      {!variantsQuery.isLoading && (
        <div className="overflow-hidden rounded-lg border">
          <Table className="text-sm">
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-9 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t('stock.field.color')}</TableHead>
                <TableHead className="h-9 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t('textileStock.variant.colorCode')}</TableHead>
                <TableHead className="h-9 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t('stock.field.size')}</TableHead>
                <TableHead className="h-9 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t('textileStock.samples')}</TableHead>
                <TableHead className="h-9 px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t('textileStock.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variants.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="px-3 py-4 text-center text-sm text-muted-foreground">
                    {t('textileStock.variant.none')}
                  </TableCell>
                </TableRow>
              )}
              {variants.map(variant => (
                // Whole row opens the variant (like the orders model tables);
                // the action icons stop propagation and take priority.
                <TableRow
                  key={variant.id}
                  className="cursor-pointer"
                  onClick={() => setVariantIdForDetail(variant.id)}
                >
                  <TableCell className="px-3 py-2">
                    <button
                      type="button"
                      className="cursor-pointer font-medium hover:underline"
                      onClick={() => setVariantIdForDetail(variant.id)}
                      aria-label={t('textileStock.variant.openNamed', { color: variant.color, size: variant.size })}
                    >
                      {variant.color}
                    </button>
                  </TableCell>
                  <TableCell className="px-3 py-2">
                    {variant.color_hex ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="inline-block size-3.5 rounded-full border border-border"
                          style={{ backgroundColor: variant.color_hex }}
                        />
                        <span className="text-muted-foreground">{variant.color_hex}</span>
                      </span>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell className="px-3 py-2">{variant.size}</TableCell>
                  <TableCell className="px-3 py-2">
                    {variant.sample_stock > 0 ? variant.sample_stock : '—'}
                  </TableCell>
                  <TableCell className="px-3 py-2">
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-blue-600 hover:bg-transparent hover:text-blue-800"
                        title={t('shared.action.edit')}
                        aria-label={t('textileStock.variant.editNamed', { color: variant.color, size: variant.size })}
                        onClick={event => {
                          event.stopPropagation()
                          setVariantIdForDetail(variant.id)
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-red-600 hover:bg-transparent hover:text-red-800"
                        title={t('shared.action.delete')}
                        aria-label={t('textileStock.variant.deleteNamed', { color: variant.color, size: variant.size })}
                        onClick={event => {
                          event.stopPropagation()
                          void deleteVariantFlow(variant, variants.length)
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <TextileCreatorDialog
        level="VARIANT"
        brandId={model.brand_id}
        modelId={model.id}
        open={creatorOpen}
        onOpenChange={setCreatorOpen}
      />
    </div>
  )
}
