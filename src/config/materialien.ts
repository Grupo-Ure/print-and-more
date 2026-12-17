// ============================================================
// MATERIAL LISTS
// The one place for every material list: a change to the range
// (about every one to two years) is made in this file only.
// A label without a word in it stands here; a worded one is a
// text of the catalog, named by its key.
// ============================================================

import type { SpecOption } from '../lib/products/specOptions'

// ------------------------------------------------------------
// COPYSHOP — Poster
// ------------------------------------------------------------
export const POSTER_MATERIALS: SpecOption[] = [
  { value: '120G_AFFICHEN', textKey: 'productForms.option.affiches120' },
  { value: '200G_SEIDENGLANZ', textKey: 'productForms.option.silkGloss200' },
  { value: '200G_GLANZ', textKey: 'productForms.option.gloss200' },
]

// ------------------------------------------------------------
// COPYSHOP — Copy Center (CC) weights
// For: flyer, folded flyer, brochure (CC), print-out
// ------------------------------------------------------------
export const CC_WEIGHTS: SpecOption[] = [
  { value: '80G', label: '80g' },
  { value: '100G', label: '100g' },
  { value: '120G', label: '120g' },
  { value: '160G', label: '160g' },
  { value: '200G', label: '200g' },
  { value: '250G', label: '250g' },
  { value: '300G', label: '300g' },
  { value: 'SONSTIGE', textKey: 'productForms.option.other' },
]

// ------------------------------------------------------------
// COPYSHOP — Offset Standard
// ------------------------------------------------------------
export const OFFSET_STANDARD_WEIGHTS: SpecOption[] = [
  { value: '115G', label: '115g' },
  { value: '135G', label: '135g' },
  { value: '170G', label: '170g' },
  { value: '250G', label: '250g' },
  { value: '300G', label: '300g' },
  { value: '350G', label: '350g' },
  { value: '400G', label: '400g' },
]

export const OFFSET_STANDARD_FINISHES: SpecOption[] = [
  { value: 'MATT', textKey: 'productForms.option.matte' },
  { value: 'GLAENZEND', textKey: 'productForms.option.glossy' },
]

// ------------------------------------------------------------
// COPYSHOP — Offset Offset
// ------------------------------------------------------------
export const OFFSET_OFFSET_WEIGHTS: SpecOption[] = [
  { value: '80G', label: '80g' },
  { value: '90G', label: '90g' },
  { value: '100G', label: '100g' },
  { value: '120G', label: '120g' },
  { value: '150G', label: '150g' },
  { value: '250G', label: '250g' },
]

// ------------------------------------------------------------
// COPYSHOP — Offset Special
// ------------------------------------------------------------
export const OFFSET_SPECIAL_PAPERS: SpecOption[] = [
  { value: '300G_FOLIENKASCHIERT', textKey: 'productForms.option.laminated300' },
  { value: 'RECYCLING', textKey: 'productForms.option.recycled' },
  { value: '250G_LEINENSTRUKTUR', textKey: 'productForms.option.linenTexture250' },
  { value: 'SONSTIGE', textKey: 'productForms.option.other' },
]

export const OFFSET_LAMINATION_FINISHES: SpecOption[] = [
  { value: 'MATT', textKey: 'productForms.option.matte' },
  { value: 'GLAENZEND', textKey: 'productForms.option.glossy' },
]

export const OFFSET_LAMINATION_SIDES: SpecOption[] = [
  { value: 'EINSEITIG', textKey: 'productForms.option.singleSided' },
  { value: 'BEIDSEITIG', textKey: 'productForms.option.doubleSided' },
]

export const OFFSET_RECYCLING_WEIGHTS: SpecOption[] = [
  { value: '80G', label: '80g' },
  { value: '135G', label: '135g' },
  { value: '150G', label: '150g' },
  { value: '300G', label: '300g' },
]

// ------------------------------------------------------------
// COPYSHOP — Business card
// ------------------------------------------------------------
export const BUSINESS_CARD_MATERIALS: SpecOption[] = [
  { value: '300G_CC', label: '300g CC' },
  { value: '350G_OFFSET', label: '350g Offset' },
  { value: '400G_OFFSET', label: '400g Offset' },
  { value: '300G_RECYCLING', textKey: 'productForms.option.recycledOffset300' },
  { value: '250G_LEINENSTRUKTUR', textKey: 'productForms.option.linenTexturedOffset250' },
  { value: 'MULTILOFT', label: 'Multiloft Offset' },
]

export const MULTILOFT_CORE_COLORS: SpecOption[] = [
  { value: 'SCHWARZ', textKey: 'productForms.option.black' },
  { value: 'ELFENBEIN', textKey: 'productForms.option.ivory' },
  { value: 'WEISS', textKey: 'productForms.option.white' },
  { value: 'ROT', textKey: 'productForms.option.red' },
  { value: 'OLIVGRUEN', textKey: 'productForms.option.oliveGreen' },
  { value: 'HELLGRUEN', textKey: 'productForms.option.lightGreen' },
  { value: 'TUERKIS', textKey: 'productForms.option.teal' },
  { value: 'LILA', textKey: 'productForms.option.purple' },
  { value: 'GELB', textKey: 'productForms.option.yellow' },
  { value: 'ORANGE', textKey: 'productForms.option.orange' },
  { value: 'MAGENTA', textKey: 'productForms.option.magenta' },
  { value: 'ROSA', textKey: 'productForms.option.pink' },
  { value: 'BLAU', textKey: 'productForms.option.blue' },
]

// ------------------------------------------------------------
// COPYSHOP — Binding
// ------------------------------------------------------------
export const BINDING_MATERIALS: SpecOption[] = [
  { value: '80G', label: '80g' },
  { value: '100G', label: '100g' },
  { value: '120G', label: '120g' },
  { value: 'SONSTIGE', textKey: 'productForms.option.other' },
]

// ------------------------------------------------------------
// COPYSHOP — Print-out
// ------------------------------------------------------------
export const PRINTOUT_MATERIALS: SpecOption[] = [
  { value: '80G', label: '80g' },
  { value: '100G', label: '100g' },
  { value: '120G', label: '120g' },
  { value: '160G', label: '160g' },
  { value: '200G', label: '200g' },
  { value: '250G', label: '250g' },
  { value: '300G', label: '300g' },
  { value: 'SONSTIGE', textKey: 'productForms.option.other' },
]

// ------------------------------------------------------------
// LFP — Sticker
// ------------------------------------------------------------
export const LFP_STICKER_MATERIALS: SpecOption[] = [
  { value: '3551', label: '3551' },
  { value: 'ULTRATACK', label: 'UltraTack' },
  { value: 'MONSTERTACK', label: 'MonsterTack' },
  { value: '3162', label: '3162' },
]

export const LFP_3551_VARIANTS: SpecOption[] = [
  { value: 'RA', label: 'RA' },
  { value: 'T', label: 'T' },
]

// ------------------------------------------------------------
// LFP — Vinyl plot
// ------------------------------------------------------------
export const LFP_FOIL_PLOTTER_MATERIALS: SpecOption[] = [
  { value: '751C', label: '751c' },
  { value: '631', label: '631' },
  { value: '8510', label: '8510' },
]
