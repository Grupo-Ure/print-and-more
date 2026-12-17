/**
 * The option lists of the list-picked spec columns of copy shop, LFP and stamp
 * products, and the labels the stored values of every type's columns display under.
 *
 * Shared by the per-type forms, which offer them, and the PDF production
 * sheet, which names a stored value — so the sheet prints the word the form
 * shows. The values are the stored codes (still German in part, see
 * CLAUDE.md "Known remaining German"); a worded one names its text by key.
 * Stamp colours and the laser lists are the glossary's; textile has its own
 * lists in `src/lib/textileOptions.ts`.
 */

import type { TFunction } from 'i18next'
import {
  POSTER_MATERIALS,
  CC_WEIGHTS,
  OFFSET_STANDARD_WEIGHTS,
  OFFSET_STANDARD_FINISHES,
  OFFSET_OFFSET_WEIGHTS,
  OFFSET_SPECIAL_PAPERS,
  OFFSET_LAMINATION_FINISHES,
  OFFSET_LAMINATION_SIDES,
  OFFSET_RECYCLING_WEIGHTS,
  BUSINESS_CARD_MATERIALS,
  MULTILOFT_CORE_COLORS,
  BINDING_MATERIALS,
  PRINTOUT_MATERIALS,
  LFP_STICKER_MATERIALS,
  LFP_3551_VARIANTS,
  LFP_FOIL_PLOTTER_MATERIALS,
} from '../../config/materialien'
import { glossaryLabel, type GlossaryGroup } from '../../i18n/glossary'
import type { en } from '../../i18n/locales/en'
import type { SingleChildProductType } from '../../types/product'

type OptionWord = keyof typeof en.productForms.option

/** A stored value, and how it reads: the key of its text, or a label that is the same in every language ("A4", "80g"). */
export type SpecOption = { value: string } & ({ label: string } | { textKey: `productForms.option.${OptionWord}` })

/** Options that read as a word of the catalog. */
const worded = (pairs: [string, OptionWord][]): SpecOption[] =>
  pairs.map(([value, word]) => ({ value, textKey: `productForms.option.${word}` }))

/** Options that read the same in every language. */
const coded = (pairs: [string, string][]): SpecOption[] => pairs.map(([value, label]) => ({ value, label }))

/** How an option reads in the language the app is shown in. */
export const optionLabel = (t: TFunction, option: SpecOption): string =>
  'textKey' in option ? t(option.textKey) : option.label

/** Several lists as one, each value once — for a column whose list depends on another field. */
const union = (...lists: SpecOption[][]): SpecOption[] => {
  const byValue = new Map<string, SpecOption>()
  for (const option of lists.flat()) if (!byValue.has(option.value)) byValue.set(option.value, option)
  return [...byValue.values()]
}

// ---------------------------------------------------------------------------
// Copy shop
// ---------------------------------------------------------------------------

export const PRODUCTION_PATH_OPTIONS = worded([['CC', 'copyCenter'], ['OFFSET', 'offset'], ['OFFEN', 'open']])
export const ORIENTATION_OPTIONS = worded([['HOCHFORMAT', 'portrait'], ['QUERFORMAT', 'landscape']])
export const COPY_SHOP_LAMINATE_OPTIONS = worded([['NEIN', 'none'], ['MATT', 'matte'], ['GLAENZEND', 'glossy']])
export const CC_MATERIAL_OPTIONS = CC_WEIGHTS

export const POSTER_FORMAT_OPTIONS: SpecOption[] = [...coded([['A4', 'A4'], ['A3', 'A3'], ['A2', 'A2'], ['A1', 'A1'], ['A0', 'A0']]), ...worded([['FREI', 'freeFormat']])]
export const POSTER_MATERIAL_OPTIONS = POSTER_MATERIALS

export const CARD_FORMAT_OPTIONS: SpecOption[] = [...worded([['DIN_LANG', 'dinLong']]), ...coded([['A7', 'A7'], ['A6', 'A6'], ['A5', 'A5'], ['A4', 'A4'], ['A3', 'A3']]), ...worded([['FREI', 'freeFormat']])]
export const FOLD_FORMAT_OPTIONS: SpecOption[] = [...worded([['DIN_LANG', 'dinLong']]), ...coded([['A7', 'A7'], ['A6', 'A6'], ['A5', 'A5'], ['A4', 'A4']]), ...worded([['FREI', 'freeFormat']])]
export const FOLD_TYPE_OPTIONS = worded([['MITTELFALZ', 'halfFold'], ['WICKELFALZ', 'rollFold'], ['ZICKZACK', 'zFold']])

const COLOR_MODE_LABELS: Record<string, string> = { '1_0': '1/0', '1_1': '1/1', '4_0': '4/0', '4_1': '4/1', '4_4': '4/4' }
/** The colour modes a type offers, labelled; with no argument, every mode. */
export const colorModeOptions = (values: string[] = Object.keys(COLOR_MODE_LABELS)): SpecOption[] =>
  values.map(value => ({ value, label: COLOR_MODE_LABELS[value] ?? value }))

export const OFFSET_TYPE_OPTIONS = worded([['STANDARD', 'standard'], ['OFFSET', 'offset'], ['SPEZIAL', 'special']])
export const OFFSET_STANDARD_WEIGHT_OPTIONS = OFFSET_STANDARD_WEIGHTS
export const OFFSET_STANDARD_FINISH_OPTIONS = OFFSET_STANDARD_FINISHES
export const OFFSET_OFFSET_WEIGHT_OPTIONS = OFFSET_OFFSET_WEIGHTS
export const SPECIAL_PAPER_OPTIONS = OFFSET_SPECIAL_PAPERS
export const LAMINATION_FINISH_OPTIONS = OFFSET_LAMINATION_FINISHES
export const LAMINATION_SIDES_OPTIONS = OFFSET_LAMINATION_SIDES
export const RECYCLING_WEIGHT_OPTIONS = OFFSET_RECYCLING_WEIGHTS

export const BROCHURE_FORMAT_OPTIONS: SpecOption[] = [...coded([['A6', 'A6'], ['A5', 'A5'], ['A4', 'A4']]), ...worded([['FREI', 'freeFormat']])]
export const BROCHURE_BINDING_OPTIONS = worded([['DRAHTHEFTUNG', 'saddleStitch'], ['RINGSÖSEN', 'ringEyelets'], ['KLEBEBINDUNG', 'perfectBinding'], ['SPIRALBINDUNG', 'spiral']])
export const BROCHURE_COVER_WEIGHT_OPTIONS = coded([['135G', '135g'], ['170G', '170g'], ['250G', '250g'], ['300G', '300g']])
export const BROCHURE_INNER_WEIGHT_OPTIONS = coded([['90G', '90g'], ['135G', '135g'], ['170G', '170g']])
export const BROCHURE_FINISH_OPTIONS = worded([['MATT', 'matte'], ['GLAENZEND', 'glossy']])

export const BUSINESS_CARD_MATERIAL_OPTIONS = BUSINESS_CARD_MATERIALS
export const BUSINESS_CARD_FORMAT_OPTIONS: SpecOption[] = [...coded([['STANDARD_85_55', '85×55 mm'], ['STANDARD_90_50', '90×50 mm']]), ...worded([['FREI', 'freeFormat']])]
export const MULTILOFT_COLOR_OPTIONS = MULTILOFT_CORE_COLORS

export const BINDING_MATERIAL_OPTIONS = BINDING_MATERIALS
export const BINDING_TYPE_OPTIONS = worded([['WIRE_O', 'wireO'], ['KUNSTSTOFFSPIRALE', 'plasticSpiral'], ['SOFTCOVER', 'softcover'], ['HARDCOVER', 'hardcover']])
export const BINDING_FORMAT_OPTIONS: SpecOption[] = [...coded([['A5', 'A5'], ['A4', 'A4'], ['A3', 'A3']]), ...worded([['FREI', 'freeFormat']])]
/** The binding colours each binding type comes in. */
export const BINDING_COLOR_OPTIONS_BY_TYPE: Record<string, SpecOption[]> = {
  WIRE_O: worded([['SCHWARZ', 'black'], ['SILBER', 'silver']]),
  KUNSTSTOFFSPIRALE: worded([['SCHWARZ', 'black'], ['WEISS', 'white']]),
  SOFTCOVER: worded([['SCHWARZ', 'black'], ['DUNKELBLAU', 'darkBlue'], ['DUNKELROT', 'darkRed']]),
  HARDCOVER: worded([['SCHWARZ', 'black'], ['DUNKELBLAU', 'darkBlue'], ['DUNKELROT', 'darkRed']]),
}

export const PRINTOUT_FORMAT_OPTIONS = coded([['A5', 'A5'], ['A4', 'A4'], ['A3', 'A3']])
export const PRINTOUT_MATERIAL_OPTIONS = PRINTOUT_MATERIALS
export const PUNCHING_OPTIONS = worded([['NEIN', 'none'], ['2_LOCH', 'twoHoles'], ['4_LOCH', 'fourHoles']])

// ---------------------------------------------------------------------------
// LFP
// ---------------------------------------------------------------------------

export const STICKER_MATERIAL_OPTIONS = LFP_STICKER_MATERIALS
export const STICKER_VARIANT_OPTIONS = LFP_3551_VARIANTS
export const FOIL_PLOTTER_MATERIAL_OPTIONS = LFP_FOIL_PLOTTER_MATERIALS
export const CONTOUR_CUT_OPTIONS = worded([['FREIFORM', 'freeform'], ['RECHTECK', 'rectangle']])
export const LFP_LAMINATE_OPTIONS = worded([['NEIN', 'none'], ['MATT', 'matte'], ['GLAENZEND', 'glossy']])
export const OUTPUT_OPTIONS = worded([['EINZEL', 'individual'], ['BOGEN', 'sheet']])
export const BOARD_MATERIAL_OPTIONS = worded([['ALUVERBUND', 'aluComposite'], ['PVC', 'pvc'], ['ACRYLGLAS', 'acrylicGlass']])
export const PRINT_SIDE_OPTIONS = worded([['EINSEITIG', 'singleSided'], ['BEIDSEITIG', 'doubleSided']])
export const ACRYLIC_PRINT_DIRECTION_OPTIONS = worded([['VORDERSEITE', 'printOnFront'], ['RUECKSEITE', 'printOnBack']])
export const BANNER_MATERIAL_OPTIONS = worded([['PVC_FRONTLIT', 'pvcFrontlit'], ['MESH', 'mesh'], ['BAUZAUNBANNER', 'fenceBanner']])
export const ROLLUP_MATERIAL_OPTIONS = worded([['PVC_FRONTLIT', 'pvcFrontlit'], ['ROLLUP_FILM', 'rollupFilm']])
export const ROLLUP_SYSTEM_OPTIONS = worded([['NEUE_KASSETTE', 'newCassette'], ['MOTIVTAUSCH', 'motifSwap']])
export const ROLLUP_WIDTH_OPTIONS = coded([['85', '85 cm'], ['100', '100 cm']])
export const INSTALLATION_OPTIONS = worded([['MIT', 'withInstallation'], ['OHNE', 'withoutInstallation']])

// ---------------------------------------------------------------------------
// Stamp
// ---------------------------------------------------------------------------

export const INK_TYPE_OPTIONS = worded([['NORMAL', 'normalInk'], ['HAUTVERTRAEGLICH', 'skinFriendlyInk'], ['TEXTIL', 'textileInk']])
export const PAD_SIZE_OPTIONS = worded([['SMALL', 'smallPad'], ['MEDIUM', 'mediumPad'], ['LARGE', 'largePad']])

// ---------------------------------------------------------------------------
// Which list a type's column is picked from
// ---------------------------------------------------------------------------

/** The options themselves, or the glossary's list whose values the column holds. */
type SpecColumns = Record<string, SpecOption[] | GlossaryGroup>

const CARD_FOLD_COLUMNS: SpecColumns = {
  production_path: PRODUCTION_PATH_OPTIONS,
  color_mode: colorModeOptions(),
  cc_material: CC_MATERIAL_OPTIONS,
  offset_type: OFFSET_TYPE_OPTIONS,
  // Which weights are offered depends on the offset type; a weight reads the same in both lists.
  offset_weight: union(OFFSET_STANDARD_WEIGHT_OPTIONS, OFFSET_OFFSET_WEIGHT_OPTIONS),
  offset_finish: OFFSET_STANDARD_FINISH_OPTIONS,
  special_paper: SPECIAL_PAPER_OPTIONS,
  lamination_finish: LAMINATION_FINISH_OPTIONS,
  lamination_sides: LAMINATION_SIDES_OPTIONS,
  recycling_weight: RECYCLING_WEIGHT_OPTIONS,
}

const BOARD_SIGN_COLUMNS: SpecColumns = {
  material: BOARD_MATERIAL_OPTIONS,
  print_side: PRINT_SIDE_OPTIONS,
}

const STAMP_COLUMNS: SpecColumns = { color: 'stampColor' }
const LASER_SIGN_COLUMNS: SpecColumns = { material: 'laserSignMaterial' }
const LASER_ORIGIN_COLUMNS: SpecColumns = { origin: 'laserOrigin' }

/**
 * Per product type, the list each list-picked column of its child table is
 * picked from. A column that is not here is free input (a text, a number, a
 * yes/no, a date) or a reference to another table.
 */
const SPEC_OPTIONS_BY_TYPE: Partial<Record<SingleChildProductType, SpecColumns>> = {
  // Copy shop
  POSTER: { format: POSTER_FORMAT_OPTIONS, material: POSTER_MATERIAL_OPTIONS, laminate: COPY_SHOP_LAMINATE_OPTIONS },
  CARD_FLYER: { ...CARD_FOLD_COLUMNS, format: CARD_FORMAT_OPTIONS },
  FOLDED_FLYER: { ...CARD_FOLD_COLUMNS, format: FOLD_FORMAT_OPTIONS, fold_type: FOLD_TYPE_OPTIONS },
  BROCHURE: {
    production_path: PRODUCTION_PATH_OPTIONS,
    format: BROCHURE_FORMAT_OPTIONS,
    orientation: ORIENTATION_OPTIONS,
    cover_material: CC_MATERIAL_OPTIONS,
    inner_material: CC_MATERIAL_OPTIONS,
    binding: BROCHURE_BINDING_OPTIONS,
    cover_weight: BROCHURE_COVER_WEIGHT_OPTIONS,
    cover_finish: BROCHURE_FINISH_OPTIONS,
    inner_weight: BROCHURE_INNER_WEIGHT_OPTIONS,
    inner_finish: BROCHURE_FINISH_OPTIONS,
  },
  BUSINESS_CARD: {
    material: BUSINESS_CARD_MATERIAL_OPTIONS,
    color_mode: colorModeOptions(),
    format: BUSINESS_CARD_FORMAT_OPTIONS,
    orientation: ORIENTATION_OPTIONS,
    multiloft_color: MULTILOFT_COLOR_OPTIONS,
  },
  BINDING: {
    material: BINDING_MATERIAL_OPTIONS,
    color_mode: colorModeOptions(),
    binding_type: BINDING_TYPE_OPTIONS,
    binding_color: union(...Object.values(BINDING_COLOR_OPTIONS_BY_TYPE)),
    format: BINDING_FORMAT_OPTIONS,
    orientation: ORIENTATION_OPTIONS,
  },
  PRINTOUT: {
    format: PRINTOUT_FORMAT_OPTIONS,
    material: PRINTOUT_MATERIAL_OPTIONS,
    color_mode: colorModeOptions(),
    punching: PUNCHING_OPTIONS,
    laminate: COPY_SHOP_LAMINATE_OPTIONS,
  },
  // LFP
  STICKER: {
    material: STICKER_MATERIAL_OPTIONS,
    material_variant: STICKER_VARIANT_OPTIONS,
    contour_cut: CONTOUR_CUT_OPTIONS,
    laminate: LFP_LAMINATE_OPTIONS,
    output: OUTPUT_OPTIONS,
  },
  SIGN_UV: { ...BOARD_SIGN_COLUMNS, acrylic_print_direction: ACRYLIC_PRINT_DIRECTION_OPTIONS },
  SIGN_FOIL: { ...BOARD_SIGN_COLUMNS, laminate: LFP_LAMINATE_OPTIONS },
  FOIL_PLOTTER: { material: FOIL_PLOTTER_MATERIAL_OPTIONS, output: OUTPUT_OPTIONS },
  BANNER: { material: BANNER_MATERIAL_OPTIONS },
  ROLLUP: { material: ROLLUP_MATERIAL_OPTIONS, rollup_system: ROLLUP_SYSTEM_OPTIONS, rollup_width: ROLLUP_WIDTH_OPTIONS },
  VEHICLE_LETTERING: { installation: INSTALLATION_OPTIONS },
  // Stamp
  TRODAT_PRINTY: STAMP_COLUMNS,
  WOODEN_STAMP: STAMP_COLUMNS,
  STAND_STAMP: STAMP_COLUMNS,
  DATE_STAMP: STAMP_COLUMNS,
  OTHER_STAMP: STAMP_COLUMNS,
  REFILL_INK: { color: 'stampColor', ink_type: INK_TYPE_OPTIONS },
  INK_PAD: { color: 'stampColor', pad_size: PAD_SIZE_OPTIONS },
  TRODAT_PAD: { color: 'stampColor' },
  // Laser
  SIGN: LASER_SIGN_COLUMNS,
  TROPHY_PLATE: LASER_SIGN_COLUMNS,
  NAME_TAG: LASER_SIGN_COLUMNS,
  GIFT_ITEM: LASER_ORIGIN_COLUMNS,
  OTHER_LASER: LASER_ORIGIN_COLUMNS,
}

/**
 * The label a stored spec value displays under, as the type's form shows it.
 * `null` when the column is not picked from a list, or holds a value its list
 * does not know — the caller then prints the value as it is.
 */
export function specOptionLabel(t: TFunction, type: SingleChildProductType, column: string, value: unknown): string | null {
  const options = SPEC_OPTIONS_BY_TYPE[type]?.[column]
  if (!options) return null
  if (typeof options === 'string') return glossaryLabel(t, options, String(value))
  const option = options.find(candidate => candidate.value === String(value))
  return option ? optionLabel(t, option) : null
}
