// Shared by the functions that name a product to someone outside the app: the
// mails (send-email), always German, and the customer's approval page
// (customer-approval). The names are the catalog's, generated into
// productTypeNames.ts — the app's own labels live in the renderer, out of
// reach here.

import { PRODUCT_TYPE_NAMES, type NameLanguage } from './productTypeNames.ts'

/** What a product of a type the catalog does not know is called. */
const UNKNOWN_PRODUCT: Record<NameLanguage, string> = { de: 'Produkt', en: 'Product' }

/** The product type's name in the language: TRODAT_PRINTY → "Trodat Printy". */
export function productLabel(type: string, language: NameLanguage): string {
  return PRODUCT_TYPE_NAMES[language][type] ?? UNKNOWN_PRODUCT[language]
}
