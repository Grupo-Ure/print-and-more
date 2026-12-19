import { useRef, useState } from 'react'
import type { TFunction } from 'i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { useWording } from '../../i18n/useWording'
import { useToast } from '../Toast'
import {
  useCreateTextileEntities,
  type BrandTarget,
  type CreateTextileEntitiesResult,
  type ModelTarget,
} from '../../queries/textileStockQueries'
import { stockInputClass } from '../stock/stockShared'
import { VariantFields, type VariantFieldsHandle } from './VariantFields'
import { failureMessage } from '../../lib/failureMessage'

/** Topmost entity being created; everything below it is optional. */
export type CreatorLevel = 'BRAND' | 'PRODUCT' | 'VARIANT'

const TITLE_KEYS = {
  BRAND: 'textileStock.create.brandTitle',
  PRODUCT: 'textileStock.create.modelTitle',
  VARIANT: 'textileStock.create.variantsTitle',
} as const satisfies Record<CreatorLevel, string>

const SUBMIT_KEYS = {
  BRAND: 'textileStock.create.brand',
  PRODUCT: 'textileStock.create.model',
  VARIANT: 'textileStock.create.variants',
} as const satisfies Record<CreatorLevel, string>

type TextileCreatorDialogProps = {
  level: CreatorLevel
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Parent brand — required from PRODUCT down. */
  brandId?: string
  /** Parent model — required at VARIANT level. */
  modelId?: string
  onCreated?: (result: CreateTextileEntitiesResult) => void
}

/**
 * The one creation dialog of the textile catalog. It always creates the level
 * it was opened at and offers each level below it behind a switch that is on
 * by default: brands are made to hold models, models to hold variants,
 * and only variants carry stock — so the whole branch is normally filled in
 * one pass. Turning a switch off stops the chain there.
 */
export function TextileCreatorDialog({
  level,
  open,
  onOpenChange,
  brandId,
  modelId,
  onCreated,
}: TextileCreatorDialogProps) {
  const { t } = useWording()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t(TITLE_KEYS[level])}</DialogTitle>
        </DialogHeader>
        {/* Remount per opening so every dialog starts empty. */}
        {open && (
          <CreatorBody
            level={level}
            brandId={brandId}
            modelId={modelId}
            onOpenChange={onOpenChange}
            onCreated={onCreated}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CreatorBody({
  level,
  brandId,
  modelId,
  onOpenChange,
  onCreated,
}: Omit<TextileCreatorDialogProps, 'open'>) {
  const { t } = useWording()
  const { showError, showSuccess } = useToast()
  const createEntities = useCreateTextileEntities()
  const variantFieldsRef = useRef<VariantFieldsHandle>(null)

  const [brandName, setBrandName] = useState('')
  const [modelName, setModelName] = useState('')
  const [articleNumber, setArticleNumber] = useState('')
  const [description, setDescription] = useState('')
  // Each level below the starting one is opt-out, never opt-in.
  const [withModel, setWithModel] = useState(true)
  const [withVariant, setWithVariant] = useState(true)

  // Levels above the opening one don't exist here (rendered out); levels
  // below it stay visible and are only disabled when switched off.
  const showsBrand = level === 'BRAND'
  const modelEnabled = level !== 'BRAND' || withModel
  // A variant needs a model to hang on: dropping the model drops it too.
  const variantEnabled = level === 'VARIANT' || (modelEnabled && withVariant)

  const submit = async (): Promise<void> => {
    let brand: BrandTarget
    if (showsBrand) {
      const trimmed = brandName.trim()
      if (!trimmed) {
        showError(t('textileStock.create.brandNameMissing'))
        return
      }
      brand = { name: trimmed }
    } else {
      if (!brandId) {
        showError(t('textileStock.create.noBrand'))
        return
      }
      brand = { id: brandId }
    }

    let model: ModelTarget | undefined
    if (level === 'VARIANT') {
      if (!modelId) {
        showError(t('textileStock.create.noModel'))
        return
      }
      model = { id: modelId }
    } else if (modelEnabled) {
      const trimmed = modelName.trim()
      if (!trimmed) {
        showError(t('textileStock.create.modelNameMissing'))
        return
      }
      model = {
        name: trimmed,
        article_number: articleNumber.trim() || null,
        description: description.trim() || null,
      }
    }

    let variants: ReturnType<NonNullable<VariantFieldsHandle['buildRows']>> = []
    if (variantEnabled) {
      // The fields toast what is missing and return null.
      const built = variantFieldsRef.current?.buildRows()
      if (!built) return
      variants = built
    }

    try {
      const result = await createEntities.mutateAsync({ brand, model, variants: variants ?? [] })
      showSuccess(successMessage(t, level, result))
      onOpenChange(false)
      onCreated?.(result)
    } catch (error) {
      showError(failureMessage(error, t('textileStock.create.failed')))
    }
  }

  return (
    <div>
      {showsBrand && (
        <div className="mb-3 rounded-xl border border-border bg-background p-3">
          <div className="mb-1.5 text-sm font-bold">{t('glossary.term.brand')}</div>
          <input
            className={cn(stockInputClass, 'w-full')}
            placeholder={t('textileStock.create.nameRequired')}
            value={brandName}
            onChange={event => setBrandName(event.target.value)}
            aria-label={t('textileStock.create.brandName')}
            autoFocus
          />
        </div>
      )}

      {showsBrand && (
        <SectionSwitch
          label={t('textileStock.create.firstModel')}
          checked={withModel}
          onCheckedChange={setWithModel}
        />
      )}

      {level !== 'VARIANT' && (
        <div
          className={cn(
            'mb-3 rounded-xl border border-border bg-background p-3 transition-opacity',
            !modelEnabled && 'opacity-50',
          )}
          aria-disabled={!modelEnabled || undefined}
        >
          <div className="mb-1.5 text-sm font-bold">{t('glossary.term.model')}</div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2">
            <input
              className={stockInputClass}
              placeholder={t('textileStock.create.nameRequired')}
              value={modelName}
              onChange={event => setModelName(event.target.value)}
              aria-label={t('textileStock.create.modelName')}
              autoFocus={level === 'PRODUCT'}
              disabled={!modelEnabled}
            />
            <input
              className={stockInputClass}
              placeholder={t('stock.field.articleNumber')}
              value={articleNumber}
              onChange={event => setArticleNumber(event.target.value)}
              aria-label={t('stock.field.articleNumber')}
              disabled={!modelEnabled}
            />
            <input
              className={cn(stockInputClass, 'col-span-full')}
              placeholder={t('textileStock.description')}
              value={description}
              onChange={event => setDescription(event.target.value)}
              aria-label={t('textileStock.description')}
              disabled={!modelEnabled}
            />
          </div>
        </div>
      )}

      {level !== 'VARIANT' && (
        <SectionSwitch
          label={t('textileStock.create.variants')}
          checked={withVariant}
          onCheckedChange={setWithVariant}
          disabled={!modelEnabled}
        />
      )}

      <VariantFields ref={variantFieldsRef} disabled={!variantEnabled} />

      <DialogFooter>
        <Button type="button" onClick={() => void submit()} disabled={createEntities.isPending}>
          {t(SUBMIT_KEYS[level])}
        </Button>
      </DialogFooter>
    </div>
  )
}

function SectionSwitch({
  label,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** A switched-off level above disables this one — visible but inert. */
  disabled?: boolean
}) {
  return (
    <div className={cn('mb-2 flex items-center gap-2.5 transition-opacity', disabled && 'opacity-50')}>
      <span className="text-sm font-bold">{label}</span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} disabled={disabled} />
    </div>
  )
}

function successMessage(t: TFunction, level: CreatorLevel, result: CreateTextileEntitiesResult): string {
  const count = result.variantCount
  if (level === 'VARIANT') {
    return count === 0 ? t('textileStock.create.noNewVariants') : t('textileStock.create.variantsCreated', { count })
  }
  if (level === 'BRAND') {
    if (!result.modelId) return t('textileStock.create.brandCreated')
    return count === 0
      ? t('textileStock.create.brandCreatedWithoutVariants')
      : t('textileStock.create.brandCreatedWithVariants', { count })
  }
  return count === 0
    ? t('textileStock.create.modelCreatedWithoutVariants')
    : t('textileStock.create.modelCreatedWithVariants', { count })
}
