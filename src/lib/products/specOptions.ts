/**
 * The option lists of the list-picked spec columns of copy shop, LFP, stamp
 * and laser products, and the labels their stored values display under.
 *
 * Shared by the per-type forms, which offer them, and the PDF production
 * sheet, which names a stored value — so the sheet prints the word the form
 * shows. The values are the stored codes (still German in part, see
 * CLAUDE.md "Known remaining German"); only the labels are for reading.
 * Textile has its own lists in `src/lib/textileOptions.ts`.
 */

import {
  POSTER_MATERIALIEN,
  CC_GRAMMATUREN,
  OFFSET_STANDARD_GRAMMATUREN,
  OFFSET_STANDARD_OBERFLAECHEN,
  OFFSET_OFFSET_GRAMMATUREN,
  OFFSET_SPEZIAL_PAPIERE,
  OFFSET_FOLIENKASCHIERUNG,
  OFFSET_FOLIENKASCHIERUNG_SEITEN,
  OFFSET_RECYCLING_GRAMMATUREN,
  VISITENKARTE_MATERIALIEN,
  MULTILOFT_FARBKERNE,
  BINDUNG_MATERIALIEN,
  AUSDRUCK_MATERIALIEN,
  LFP_AUFKLEBER_MATERIALIEN,
  LFP_3551_VARIANTEN,
  LFP_FOLIENPLOTT_MATERIALIEN,
} from '../../config/materialien'
import { LASER_ORIGINS, LASER_ORIGIN_LABELS, LASER_SIGN_MATERIALS, LASER_SIGN_MATERIAL_LABELS } from '../../types/laser'
import { REFILL_INK_COLORS, STAMP_COLORS, STAMP_COLOR_LABELS } from '../../types/stamp'
import type { SingleChildProductType } from '../../types/product'

export type SpecOption = { value: string; label: string }

const fromMaterials = (rows: readonly { wert: string; anzeige: string }[]): SpecOption[] =>
  rows.map(row => ({ value: row.wert, label: row.anzeige }))

const fromPairs = (pairs: [string, string][]): SpecOption[] => pairs.map(([value, label]) => ({ value, label }))

/** Several lists as one, each value once — for a column whose list depends on another field. */
const union = (...lists: SpecOption[][]): SpecOption[] => {
  const byValue = new Map<string, SpecOption>()
  for (const option of lists.flat()) if (!byValue.has(option.value)) byValue.set(option.value, option)
  return [...byValue.values()]
}

// ---------------------------------------------------------------------------
// Copy shop
// ---------------------------------------------------------------------------

export const PRODUCTION_PATH_OPTIONS = fromPairs([['CC', 'Copy Center'], ['OFFSET', 'Offset'], ['OFFEN', 'Open']])
export const ORIENTATION_OPTIONS = fromPairs([['HOCHFORMAT', 'Portrait'], ['QUERFORMAT', 'Landscape']])
export const COPY_SHOP_LAMINATE_OPTIONS = fromPairs([['NEIN', 'None'], ['MATT', 'Matte'], ['GLAENZEND', 'Glossy']])
export const CC_MATERIAL_OPTIONS = fromMaterials(CC_GRAMMATUREN)

export const POSTER_FORMAT_OPTIONS = fromPairs([['A4', 'A4'], ['A3', 'A3'], ['A2', 'A2'], ['A1', 'A1'], ['A0', 'A0'], ['FREI', 'Free']])
export const POSTER_MATERIAL_OPTIONS = fromMaterials(POSTER_MATERIALIEN)

export const CARD_FORMAT_OPTIONS = fromPairs([['DIN_LANG', 'DIN long'], ['A7', 'A7'], ['A6', 'A6'], ['A5', 'A5'], ['A4', 'A4'], ['A3', 'A3'], ['FREI', 'Free']])
export const FOLD_FORMAT_OPTIONS = fromPairs([['DIN_LANG', 'DIN long'], ['A7', 'A7'], ['A6', 'A6'], ['A5', 'A5'], ['A4', 'A4'], ['FREI', 'Free']])
export const FOLD_TYPE_OPTIONS = fromPairs([['MITTELFALZ', 'Half fold'], ['WICKELFALZ', 'Roll fold'], ['ZICKZACK', 'Z-fold']])

const COLOR_MODE_LABELS: Record<string, string> = { '1_0': '1/0', '1_1': '1/1', '4_0': '4/0', '4_1': '4/1', '4_4': '4/4' }
/** The colour modes a type offers, labelled; with no argument, every mode. */
export const colorModeOptions = (values: string[] = Object.keys(COLOR_MODE_LABELS)): SpecOption[] =>
  values.map(value => ({ value, label: COLOR_MODE_LABELS[value] ?? value }))

export const OFFSET_TYPE_OPTIONS = fromPairs([['STANDARD', 'Standard'], ['OFFSET', 'Offset'], ['SPEZIAL', 'Special']])
export const OFFSET_STANDARD_WEIGHT_OPTIONS = fromMaterials(OFFSET_STANDARD_GRAMMATUREN)
export const OFFSET_STANDARD_FINISH_OPTIONS = fromMaterials(OFFSET_STANDARD_OBERFLAECHEN)
export const OFFSET_OFFSET_WEIGHT_OPTIONS = fromMaterials(OFFSET_OFFSET_GRAMMATUREN)
export const SPECIAL_PAPER_OPTIONS = fromMaterials(OFFSET_SPEZIAL_PAPIERE)
export const LAMINATION_FINISH_OPTIONS = fromMaterials(OFFSET_FOLIENKASCHIERUNG)
export const LAMINATION_SIDES_OPTIONS = fromMaterials(OFFSET_FOLIENKASCHIERUNG_SEITEN)
export const RECYCLING_WEIGHT_OPTIONS = fromMaterials(OFFSET_RECYCLING_GRAMMATUREN)

export const BROCHURE_FORMAT_OPTIONS = fromPairs([['A6', 'A6'], ['A5', 'A5'], ['A4', 'A4'], ['FREI', 'Free']])
export const BROCHURE_BINDING_OPTIONS = fromPairs([['DRAHTHEFTUNG', 'Saddle stitch'], ['RINGSÖSEN', 'Ring eyelets'], ['KLEBEBINDUNG', 'Perfect binding'], ['SPIRALBINDUNG', 'Spiral']])
export const BROCHURE_COVER_WEIGHT_OPTIONS = fromPairs([['135G', '135g'], ['170G', '170g'], ['250G', '250g'], ['300G', '300g']])
export const BROCHURE_INNER_WEIGHT_OPTIONS = fromPairs([['90G', '90g'], ['135G', '135g'], ['170G', '170g']])
export const BROCHURE_FINISH_OPTIONS = fromPairs([['MATT', 'Matte'], ['GLAENZEND', 'Glossy']])

export const BUSINESS_CARD_MATERIAL_OPTIONS = fromMaterials(VISITENKARTE_MATERIALIEN)
export const BUSINESS_CARD_FORMAT_OPTIONS = fromPairs([['STANDARD_85_55', '85×55 mm'], ['STANDARD_90_50', '90×50 mm'], ['FREI', 'Free']])
export const MULTILOFT_COLOR_OPTIONS = fromMaterials(MULTILOFT_FARBKERNE)

export const BINDING_MATERIAL_OPTIONS = fromMaterials(BINDUNG_MATERIALIEN)
export const BINDING_TYPE_OPTIONS = fromPairs([['WIRE_O', 'Wire-O'], ['KUNSTSTOFFSPIRALE', 'Plastic spiral'], ['SOFTCOVER', 'Softcover'], ['HARDCOVER', 'Hardcover']])
export const BINDING_FORMAT_OPTIONS = fromPairs([['A5', 'A5'], ['A4', 'A4'], ['A3', 'A3'], ['FREI', 'Free']])
/** The binding colours each binding type comes in. */
export const BINDING_COLOR_OPTIONS_BY_TYPE: Record<string, SpecOption[]> = {
  WIRE_O: fromPairs([['SCHWARZ', 'Black'], ['SILBER', 'Silver']]),
  KUNSTSTOFFSPIRALE: fromPairs([['SCHWARZ', 'Black'], ['WEISS', 'White']]),
  SOFTCOVER: fromPairs([['SCHWARZ', 'Black'], ['DUNKELBLAU', 'Dark blue'], ['DUNKELROT', 'Dark red']]),
  HARDCOVER: fromPairs([['SCHWARZ', 'Black'], ['DUNKELBLAU', 'Dark blue'], ['DUNKELROT', 'Dark red']]),
}

export const PRINTOUT_FORMAT_OPTIONS = fromPairs([['A5', 'A5'], ['A4', 'A4'], ['A3', 'A3']])
export const PRINTOUT_MATERIAL_OPTIONS = fromMaterials(AUSDRUCK_MATERIALIEN)
export const PUNCHING_OPTIONS = fromPairs([['NEIN', 'None'], ['2_LOCH', '2-hole'], ['4_LOCH', '4-hole']])

// ---------------------------------------------------------------------------
// LFP
// ---------------------------------------------------------------------------

export const STICKER_MATERIAL_OPTIONS = fromMaterials(LFP_AUFKLEBER_MATERIALIEN)
export const STICKER_VARIANT_OPTIONS: SpecOption[] = LFP_3551_VARIANTEN.flatMap(variant =>
  variant.wert == null ? [] : [{ value: variant.wert, label: variant.anzeige }],
)
export const FOIL_PLOTTER_MATERIAL_OPTIONS = fromMaterials(LFP_FOLIENPLOTT_MATERIALIEN)
export const CONTOUR_CUT_OPTIONS = fromPairs([['FREIFORM', 'Freeform'], ['RECHTECK', 'Rectangle']])
export const LFP_LAMINATE_OPTIONS = fromPairs([['NEIN', 'None'], ['MATT', 'Matte'], ['GLAENZEND', 'Glossy']])
export const OUTPUT_OPTIONS = fromPairs([['EINZEL', 'Individual'], ['BOGEN', 'Sheet']])
export const BOARD_MATERIAL_OPTIONS = fromPairs([['ALUVERBUND', 'Alu-Composite'], ['PVC', 'PVC'], ['ACRYLGLAS', 'Acrylic glass']])
export const PRINT_SIDE_OPTIONS = fromPairs([['EINSEITIG', 'Single-sided'], ['BEIDSEITIG', 'Double-sided']])
export const ACRYLIC_PRINT_DIRECTION_OPTIONS = fromPairs([['VORDERSEITE', 'Front'], ['RUECKSEITE', 'Back']])
export const BANNER_MATERIAL_OPTIONS = fromPairs([['PVC_FRONTLIT', 'PVC Frontlit'], ['MESH', 'Mesh'], ['BAUZAUNBANNER', 'Fence banner']])
export const ROLLUP_MATERIAL_OPTIONS = fromPairs([['PVC_FRONTLIT', 'PVC Frontlit'], ['ROLLUP_FILM', 'Roll-up film']])
export const ROLLUP_SYSTEM_OPTIONS = fromPairs([['NEUE_KASSETTE', 'New cassette'], ['MOTIVTAUSCH', 'Motif swap']])
export const ROLLUP_WIDTH_OPTIONS = fromPairs([['85', '85 cm'], ['100', '100 cm']])
export const INSTALLATION_OPTIONS = fromPairs([['MIT', 'With installation'], ['OHNE', 'Without']])

// ---------------------------------------------------------------------------
// Stamp
// ---------------------------------------------------------------------------

export const STAMP_COLOR_OPTIONS: SpecOption[] = STAMP_COLORS.map(color => ({ value: color, label: STAMP_COLOR_LABELS[color] }))
export const REFILL_COLOR_OPTIONS: SpecOption[] = REFILL_INK_COLORS.map(color => ({ value: color, label: STAMP_COLOR_LABELS[color] }))
export const INK_TYPE_OPTIONS = fromPairs([['NORMAL', 'Normal'], ['HAUTVERTRAEGLICH', 'Skin-friendly'], ['TEXTIL', 'Textile']])
export const PAD_SIZE_OPTIONS = fromPairs([['SMALL', 'Small'], ['MEDIUM', 'Medium'], ['LARGE', 'Large']])

// ---------------------------------------------------------------------------
// Laser
// ---------------------------------------------------------------------------

export const LASER_SIGN_MATERIAL_OPTIONS: SpecOption[] = LASER_SIGN_MATERIALS.map(material => ({ value: material, label: LASER_SIGN_MATERIAL_LABELS[material] }))
export const LASER_ORIGIN_OPTIONS: SpecOption[] = LASER_ORIGINS.map(origin => ({ value: origin, label: LASER_ORIGIN_LABELS[origin] }))

// ---------------------------------------------------------------------------
// Which list a type's column is picked from
// ---------------------------------------------------------------------------

const CARD_FOLD_COLUMNS: Record<string, SpecOption[]> = {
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

const BOARD_SIGN_COLUMNS: Record<string, SpecOption[]> = {
  material: BOARD_MATERIAL_OPTIONS,
  print_side: PRINT_SIDE_OPTIONS,
}

const STAMP_COLUMNS: Record<string, SpecOption[]> = { color: STAMP_COLOR_OPTIONS }
const LASER_SIGN_COLUMNS: Record<string, SpecOption[]> = { material: LASER_SIGN_MATERIAL_OPTIONS }
const LASER_ORIGIN_COLUMNS: Record<string, SpecOption[]> = { origin: LASER_ORIGIN_OPTIONS }

/**
 * Per product type, the list each list-picked column of its child table is
 * picked from. A column that is not here is free input (a text, a number, a
 * yes/no, a date) or a reference to another table.
 */
const SPEC_OPTIONS_BY_TYPE: Partial<Record<SingleChildProductType, Record<string, SpecOption[]>>> = {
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
  REFILL_INK: { color: REFILL_COLOR_OPTIONS, ink_type: INK_TYPE_OPTIONS },
  INK_PAD: { color: REFILL_COLOR_OPTIONS, pad_size: PAD_SIZE_OPTIONS },
  TRODAT_PAD: { color: REFILL_COLOR_OPTIONS },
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
export function specOptionLabel(type: SingleChildProductType, column: string, value: unknown): string | null {
  const options = SPEC_OPTIONS_BY_TYPE[type]?.[column]
  if (!options) return null
  return options.find(option => option.value === String(value))?.label ?? null
}
