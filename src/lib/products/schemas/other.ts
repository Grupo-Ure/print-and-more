/** OTHER (Other department) — translated from `validateOtherDetail`. Single type;
 *  `quantity` is optional-if-present (unlike every other product type). */
import { z } from 'zod'
import type { TablesInsert } from '../../../types/supabase'
import { addError, loose, isQuantityValidIfPresent, parseRequiredString, qtyOut, strOut } from './_shared'

export const otherSchema = loose([
  'quantity', 'description',
]).transform((d, ctx) => {
  if (!parseRequiredString(d.description)) addError(ctx, 'description', 'glossary.term.required')
  if (!isQuantityValidIfPresent(d.quantity)) addError(ctx, 'quantity', 'productForms.invalid.quantity')
  return {
    quantity: qtyOut(d.quantity),
    description: strOut(d.description),
  }
})

export type OtherFields = z.infer<typeof otherSchema>
true satisfies OtherFields extends Omit<TablesInsert<'other_products'>, 'product_id'> ? true : never
