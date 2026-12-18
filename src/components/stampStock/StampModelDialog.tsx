import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { useToast } from '../Toast'
import { glossaryLabel } from '../../i18n/glossary'
import { useWording } from '../../i18n/useWording'
import { REFILL_INK_COLORS } from '../../types/stamp'
import {
  useCreateStampModel,
  usePadArticleNumbers,
  useUpdateStampModel,
} from '../../queries/stampStockQueries'
import { stockInputClass } from '../stock/stockShared'
import { TEST_IDS } from '@e2e/support/testIds'
import { STAMP_TYPES, typeLabel, type StampModelRow, type StampType } from './stampStockShared'
import { failureMessage } from '../../lib/failureMessage'

/** Types that are physical stamp bodies with a print area. */
const STAMP_BODY_TYPES: readonly StampType[] = ['TRODAT_PRINTY', 'WOODEN_STAMP', 'STAND_STAMP', 'DATE_STAMP']

const PAD_SIZES = ['SMALL', 'MEDIUM', 'LARGE'] as const
const PAD_SIZE_LABEL_KEYS = {
  SMALL: 'productForms.option.smallPad',
  MEDIUM: 'productForms.option.mediumPad',
  LARGE: 'productForms.option.largePad',
} as const satisfies Record<(typeof PAD_SIZES)[number], string>

type FormState = {
  type: StampType
  name: string
  article_number: string
  max_width_mm: string
  max_height_mm: string
  print_area: string
  replacement_pad_article_number: string
  color: string
  size: string
  net_price: string
  min_stock: string
  note: string
}

const EMPTY_FORM: FormState = {
  type: 'TRODAT_PRINTY',
  name: '',
  article_number: '',
  max_width_mm: '',
  max_height_mm: '',
  print_area: '',
  replacement_pad_article_number: '',
  color: '',
  size: '',
  net_price: '',
  min_stock: '0',
  note: '',
}

function formFromModel(model: StampModelRow): FormState {
  return {
    type: model.type as StampType,
    name: model.name,
    article_number: model.article_number ?? '',
    max_width_mm: model.max_width_mm != null ? String(model.max_width_mm) : '',
    max_height_mm: model.max_height_mm != null ? String(model.max_height_mm) : '',
    print_area: model.print_area ?? '',
    replacement_pad_article_number: model.replacement_pad_article_number ?? '',
    color: model.color ?? '',
    size: model.size ?? '',
    net_price: model.net_price != null ? String(model.net_price) : '',
    min_stock: String(model.min_stock ?? 0),
    note: model.note ?? '',
  }
}

type StampModelDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Present ⇒ edit mode; absent ⇒ create mode. */
  model?: StampModelRow | null
}

/** Create/edit dialog for a `stamp_models` row; fields adapt to the type. */
export function StampModelDialog({ open, onOpenChange, model }: StampModelDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[85vh] overflow-y-auto sm:max-w-lg"
        data-testid={TEST_IDS.stampStock.modelDialog.root}
      >
        {/* Keyed remount seeds the form per target — no effect needed. */}
        <StampModelForm key={model?.id ?? 'new'} model={model} onOpenChange={onOpenChange} />
      </DialogContent>
    </Dialog>
  )
}

function StampModelForm({
  model,
  onOpenChange,
}: {
  model?: StampModelRow | null
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useWording()
  const { showError } = useToast()
  const createModel = useCreateStampModel()
  const updateModel = useUpdateStampModel()
  const padArticleNumbersQuery = usePadArticleNumbers()

  const isEdit = model != null
  const [form, setForm] = useState<FormState>(() => (model ? formFromModel(model) : EMPTY_FORM))

  const setField = (field: keyof FormState) => (value: string) =>
    setForm(state => ({ ...state, [field]: value }))

  const isBodyType = STAMP_BODY_TYPES.includes(form.type)
  const showColor = form.type === 'TRODAT_PAD' || form.type === 'INK_PAD_PRODUCT'
  const showSize = form.type === 'INK_PAD_PRODUCT'
  const showReplacementPad = form.type === 'TRODAT_PRINTY'

  const parseOptionalInt = (raw: string): number | null | 'invalid' => {
    const trimmed = raw.trim()
    if (trimmed === '') return null
    const value = parseInt(trimmed, 10)
    return Number.isInteger(value) && value >= 0 ? value : 'invalid'
  }

  const save = (): void => {
    const name = form.name.trim()
    if (!name) {
      showError(t('stampStock.model.nameRequired'))
      return
    }
    const articleNumber = form.article_number.trim()
    if (form.type === 'TRODAT_PAD' && !articleNumber) {
      showError(t('stampStock.model.padNeedsArticleNumber'))
      return
    }
    if (form.type === 'TRODAT_PAD' && !form.color) {
      showError(t('stampStock.model.padNeedsColor'))
      return
    }
    if (form.type === 'INK_PAD_PRODUCT' && !form.size) {
      showError(t('stampStock.model.padNeedsSize'))
      return
    }
    const maxWidth = parseOptionalInt(form.max_width_mm)
    const maxHeight = parseOptionalInt(form.max_height_mm)
    if (maxWidth === 'invalid' || maxHeight === 'invalid') {
      showError(t('stampStock.model.invalidPrintArea'))
      return
    }
    const minStock = parseOptionalInt(form.min_stock)
    if (minStock === 'invalid') {
      showError(t('stock.invalidMinimumStock'))
      return
    }
    const netPriceRaw = form.net_price.trim().replace(',', '.')
    const netPrice = netPriceRaw === '' ? null : Number(netPriceRaw)
    if (netPrice != null && (!Number.isFinite(netPrice) || netPrice < 0)) {
      showError(t('stampStock.model.invalidNetPrice'))
      return
    }

    const fields = {
      name,
      article_number: articleNumber || null,
      max_width_mm: isBodyType ? maxWidth : null,
      max_height_mm: isBodyType ? maxHeight : null,
      print_area: isBodyType ? form.print_area.trim() || null : null,
      replacement_pad_article_number: showReplacementPad
        ? form.replacement_pad_article_number.trim() || null
        : null,
      color: showColor ? form.color || null : null,
      size: showSize ? form.size || null : null,
      net_price: netPrice,
      min_stock: minStock ?? 0,
      note: form.note.trim() || null,
    }

    const mutationHandlers = {
      onSuccess: () => onOpenChange(false),
      onError: (error: unknown) =>
        showError(failureMessage(error, t(isEdit ? 'stampStock.modelNotUpdated' : 'stampStock.model.notCreated'))),
    }
    if (isEdit) {
      updateModel.mutate({ modelId: model.id, patch: fields }, mutationHandlers)
    } else {
      // A new model starts at stock 0 (the database's default; nobody writes
      // stock directly) — its first stock is booked in from the stock table.
      createModel.mutate({ ...fields, type: form.type, is_active: true }, mutationHandlers)
    }
  }

  const saving = createModel.isPending || updateModel.isPending

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? t('stock.editNamed', { name: model.name }) : t('stampStock.model.new')}</DialogTitle>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
        <label className="flex flex-col gap-1 text-sm">
          {t('stampStock.field.type')}
          <select
            className={stockInputClass}
            value={form.type}
            disabled={isEdit}
            onChange={event => setField('type')(event.target.value)}
            title={isEdit ? t('stampStock.model.typeLocked') : undefined}
          >
            {STAMP_TYPES.map(type => (
              <option key={type} value={type}>
                {typeLabel(t, type)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('shared.field.name')} *
          <input
            className={stockInputClass}
            value={form.name}
            onChange={event => setField('name')(event.target.value)}
            placeholder={t('stampStock.model.nameExample', { type: typeLabel(t, form.type) })}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('stock.field.articleNumber')}{form.type === 'TRODAT_PAD' ? ' *' : ''}
          <input
            className={stockInputClass}
            value={form.article_number}
            onChange={event => setField('article_number')(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          {t('stampStock.model.netPrice')}
          <input
            className={stockInputClass}
            inputMode="decimal"
            value={form.net_price}
            onChange={event => setField('net_price')(event.target.value)}
          />
        </label>

        {isBodyType && (
          <>
            <label className="flex flex-col gap-1 text-sm">
              {t('stampStock.model.maxWidth')}
              <input
                className={stockInputClass}
                inputMode="numeric"
                value={form.max_width_mm}
                onChange={event => setField('max_width_mm')(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {t('stampStock.model.maxHeight')}
              <input
                className={stockInputClass}
                inputMode="numeric"
                value={form.max_height_mm}
                onChange={event => setField('max_height_mm')(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              {t('stampStock.field.printArea')}
              <input
                className={stockInputClass}
                value={form.print_area}
                onChange={event => setField('print_area')(event.target.value)}
                placeholder={t('stampStock.model.printAreaExample')}
              />
            </label>
          </>
        )}

        {showReplacementPad && (
          <label className="flex flex-col gap-1 text-sm">
            {t('stampStock.model.replacementPad')}
            <input
              className={stockInputClass}
              list="stamp-pad-article-numbers"
              value={form.replacement_pad_article_number}
              onChange={event => setField('replacement_pad_article_number')(event.target.value)}
              title={t('stampStock.model.replacementPadHint')}
            />
            <datalist id="stamp-pad-article-numbers">
              {(padArticleNumbersQuery.data ?? []).map(articleNumber => (
                <option key={articleNumber} value={articleNumber} />
              ))}
            </datalist>
          </label>
        )}

        {showColor && (
          <label className="flex flex-col gap-1 text-sm">
            {t('stock.field.color')}{form.type === 'TRODAT_PAD' ? ' *' : ''}
            <select
              className={stockInputClass}
              value={form.color}
              onChange={event => setField('color')(event.target.value)}
            >
              <option value="">—</option>
              {REFILL_INK_COLORS.map(colorCode => (
                <option key={colorCode} value={colorCode}>
                  {glossaryLabel(t, 'stampColor', colorCode)}
                </option>
              ))}
            </select>
          </label>
        )}

        {showSize && (
          <label className="flex flex-col gap-1 text-sm">
            {t('stock.field.size')} *
            <select
              className={stockInputClass}
              value={form.size}
              onChange={event => setField('size')(event.target.value)}
            >
              <option value="">—</option>
              {PAD_SIZES.map(sizeCode => (
                <option key={sizeCode} value={sizeCode}>
                  {t(PAD_SIZE_LABEL_KEYS[sizeCode])}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1 text-sm">
          {t('stock.field.minStock')}
          <input
            className={stockInputClass}
            inputMode="numeric"
            value={form.min_stock}
            onChange={event => setField('min_stock')(event.target.value)}
          />
        </label>
        <label className="col-span-2 flex flex-col gap-1 text-sm">
          {t('shared.field.note')}
          <textarea
            className={cn(stockInputClass, 'h-auto min-h-16 py-1.5')}
            value={form.note}
            onChange={event => setField('note')(event.target.value)}
          />
        </label>
      </div>

      {!isEdit && (
        <p className="text-xs text-muted-foreground">
          {t('stampStock.model.startsEmpty')}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          data-testid={TEST_IDS.stampStock.modelDialog.cancel}
          onClick={() => onOpenChange(false)}
        >
          {t('shared.action.cancel')}
        </Button>
        <Button type="button" data-testid={TEST_IDS.stampStock.modelDialog.save} onClick={save} disabled={saving}>
          {t(isEdit ? 'shared.action.save' : 'stampStock.model.create')}
        </Button>
      </div>
    </>
  )
}
