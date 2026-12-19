/**
 * Which product types each department offers, and what each type is called.
 *
 * Display data, not UI: the add dialog's type picker, the duplicate dialog's
 * rows, the order history's sentences and the PDF production sheet all name a
 * type. It sits beside `roleLabels.ts` for the same reason — the names of a
 * stored enum, read from anywhere. The form that *edits* each type stays with
 * the forms, in `components/products/productTypes.tsx`.
 */

import type { TFunction } from 'i18next'
import { glossaryLabel } from '../i18n/glossary'
import { COPY_SHOP_TYPES } from '../types/copyshop'
import { LASER_TYPES } from '../types/laser'
import { LFP_TYPES } from '../types/lfp'
import { STAMP_ALL_TYPES } from '../types/stamp'
import { TEXTILE_ALL_TYPES } from '../types/textile'
import type { Department } from '../types/database'

/** The types a department's add dialog offers, in picker order. */
export const PRODUCT_TYPES_BY_DEPARTMENT: Record<Department, readonly string[]> = {
  COPYSHOP: COPY_SHOP_TYPES,
  STAMP: STAMP_ALL_TYPES,
  LFP: LFP_TYPES,
  LASER_ENGRAVING: LASER_TYPES,
  TEXTILE: TEXTILE_ALL_TYPES,
  OTHER: ['OTHER'],
}

/** A type's name, whatever its department (history sentences, row titles). */
export function productTypeLabel(t: TFunction, type: string): string {
  return glossaryLabel(t, 'productType', type)
}
