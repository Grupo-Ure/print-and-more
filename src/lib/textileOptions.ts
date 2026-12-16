/**
 * The values a textile batch's list-picked columns can hold, in picker order;
 * their words are the glossary's (`src/i18n/glossary.ts`). The values mirror
 * the columns on `textile_garments` and `textile_designs`.
 */

/** Who supplies the garment (`textile_garments.origin`). */
export const TEXTILE_ORIGINS = ['SHOP_SUPPLIED', 'CUSTOMER_SUPPLIED'] as const

/** What the garment is, for a free-text line (`textile_garments.garment_type`). */
export const TEXTILE_GARMENT_TYPES = ['T_SHIRT', 'POLO', 'SWEATSHIRT', 'HOODIE', 'ZIP_HOODIE', 'JACKET', 'OTHER'] as const

/** Where a design sits on the garment (`textile_designs.placement`). */
export const TEXTILE_PLACEMENTS = ['CHEST_LEFT', 'CHEST_CENTRE', 'CHEST_RIGHT', 'BACK', 'SLEEVE_LEFT', 'SLEEVE_RIGHT', 'OTHER'] as const

/** How large the design is applied (`textile_designs.size`). */
export const TEXTILE_APPLICATION_SIZES = ['SMALL', 'MEDIUM', 'LARGE', 'CUSTOM'] as const

/** The look of a text design's font (`textile_designs.font_class`). */
export const TEXTILE_FONT_CLASSES = ['SANS_SERIF', 'SERIF', 'ELEGANT', 'PLAYFUL'] as const
