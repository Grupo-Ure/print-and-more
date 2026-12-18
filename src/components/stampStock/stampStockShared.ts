import type { TFunction } from 'i18next'
import { glossaryLabel } from '../../i18n/glossary'
import { DATE_STYLES } from '../../i18n/languages'
import type { AppLanguage } from '../../types/database'
import type { Database } from '../../types/supabase'
import { stockStatus, type StockStatus } from '../stock/stockShared'

export type StampModelRow = Database['public']['Tables']['stamp_models']['Row']

export type StampType =
  | 'TRODAT_PRINTY'
  | 'WOODEN_STAMP'
  | 'STAND_STAMP'
  | 'DATE_STAMP'
  | 'INK_PAD_PRODUCT'
  | 'TRODAT_PAD'

/** The types in the order the filter and the model dialog offer them. */
export const STAMP_TYPES: readonly StampType[] = [
  'TRODAT_PRINTY',
  'WOODEN_STAMP',
  'STAND_STAMP',
  'DATE_STAMP',
  'TRODAT_PAD',
  'INK_PAD_PRODUCT',
]

/** The word for a model's type: the product type of the same name, except the stamp pad, which the catalog names its own way. */
export function typeLabel(t: TFunction, type: string): string {
  return type === 'INK_PAD_PRODUCT' ? t('stampStock.stampPad') : glossaryLabel(t, 'productType', type)
}

/** Display label for a stored ink-colour code; unknown codes pass through. */
export function colorLabel(t: TFunction, colorCode: string | null | undefined): string {
  if (colorCode == null || colorCode === '') return '—'
  return glossaryLabel(t, 'stampColor', colorCode)
}

export function formatNetRetailPrice(value: number | null | undefined, language: AppLanguage): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return new Intl.NumberFormat(DATE_STYLES[language].numeric, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function statusInfo(model: StampModelRow): StockStatus {
  return stockStatus(model.stock, model.min_stock)
}

export type OrderListRow = StampModelRow & {
  openQuantity: number
  orderQuantity: number
}
