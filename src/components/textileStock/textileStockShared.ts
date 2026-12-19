import type { VariantRow, VariantWithDetails } from '../../services/textileMasterDataService'
import { stockStatus, type StockStatus } from '../stock/stockShared'

export const SIZE_RUNS = {
  STANDARD: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'],
  REDUCED: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
  KIDS: ['98/104', '110/116', '122/128', '134/146', '152/161'],
  UNISEX: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'],
} as const

export type SizeRunPreset = keyof typeof SIZE_RUNS | 'CUSTOM'

/** The size runs in the order the variant fields offer them. */
export const SIZE_RUN_PRESETS: readonly SizeRunPreset[] = ['STANDARD', 'REDUCED', 'KIDS', 'UNISEX', 'CUSTOM']

export function sizesForPreset(preset: SizeRunPreset, customSizes: readonly string[]): string[] {
  if (preset === 'CUSTOM') return [...customSizes]
  return [...SIZE_RUNS[preset]]
}

function oneNested<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null
  return Array.isArray(value) ? (value[0] ?? null) : value
}

export function brandFromVariant(variant: VariantWithDetails): string {
  const model = oneNested(variant.textile_models)
  return oneNested(model?.textile_brands)?.name ?? ''
}

export function modelNameFromVariant(variant: VariantWithDetails): string {
  return oneNested(variant.textile_models)?.name ?? '—'
}

/** available = stock − sample_stock: what bookings and releases may consume. */
export function availableStock(variant: Pick<VariantRow, 'stock' | 'sample_stock'>): number {
  return variant.stock - variant.sample_stock
}

/** Stock status over the available amount — declared samples are excluded. */
export function variantStatus(variant: VariantRow): StockStatus {
  return stockStatus(availableStock(variant), variant.min_stock)
}
