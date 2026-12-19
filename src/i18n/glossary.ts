import type { TFunction } from 'i18next'
import type { FileRole } from '../services/fileService'
import type { TEXTILE_APPLICATION_SIZES, TEXTILE_FONT_CLASSES, TEXTILE_GARMENT_TYPES, TEXTILE_ORIGINS, TEXTILE_PLACEMENTS } from '../lib/textileOptions'
import type { DeliveryChoice, Department, OrderStatus, PaymentMethod, Priority, ProductStatus, UserRole } from '../types/database'
import type { LaserOrigin, LaserSignMaterial } from '../types/laser'
import type { ProductType } from '../types/product'
import type { StampColor } from '../types/stamp'
import type { Database } from '../types/supabase'
import { en } from './locales/en'

/** The values each list has to name: one that gets a new value and no word for it does not compile. */
type GlossaryValues = {
  orderStatus: OrderStatus
  productStatus: ProductStatus
  approvalStatus: Database['public']['Enums']['approval_request_status']
  department: Department
  productType: ProductType
  role: UserRole
  fileRole: FileRole
  delivery: DeliveryChoice
  priority: Priority
  paymentMethod: PaymentMethod
  stampColor: StampColor
  laserSignMaterial: LaserSignMaterial
  laserOrigin: LaserOrigin
  garmentOrigin: (typeof TEXTILE_ORIGINS)[number]
  garmentType: (typeof TEXTILE_GARMENT_TYPES)[number]
  designPlacement: (typeof TEXTILE_PLACEMENTS)[number]
  designSize: (typeof TEXTILE_APPLICATION_SIZES)[number]
  fontClass: (typeof TEXTILE_FONT_CLASSES)[number]
}

const WORDS: { [Group in keyof GlossaryValues]: Record<GlossaryValues[Group], string> } = en.glossary

/** A list of the glossary: the values of one enum, each with its word. */
export type GlossaryGroup = keyof GlossaryValues

/** The word for a stored value. A value the glossary does not know reads as it is. */
export function glossaryLabel(t: TFunction, group: GlossaryGroup, value: string): string {
  if (!Object.hasOwn(WORDS[group], value)) return value
  // The key is put together from a stored value, so its type cannot name it; the line above checks it.
  return (t as (key: string) => string)(`glossary.${group}.${value}`)
}

/** The values on offer in a picker, each with its word. */
export function glossaryOptions<Value extends string>(
  t: TFunction,
  group: GlossaryGroup,
  values: readonly Value[],
): { value: Value; label: string }[] {
  return values.map(value => ({ value, label: glossaryLabel(t, group, value) }))
}
