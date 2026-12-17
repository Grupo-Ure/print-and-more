/**
 * The PDF production sheet — one sheet per **product**, printed from the
 * product header in either view.
 *
 * Under the job model the sheet belonged to a job and tabulated the products it
 * held, so the spec was a wide table with one column per field any of them used.
 * A product is the unit of work now: the sheet describes exactly one, so its
 * spec reads as a label/value list of that type's own fields, and the
 * header states the product's *effective* deadline, delivery and priority — what
 * the floor must actually work to — rather than the order's raw values.
 *
 * Textile is the exception its batch model makes it: instead of one spec it
 * prints the batch's garment lines and the designs applied to them.
 *
 * It prints in the language of the person who prints it. Dates stay German
 * (`formatDateDe`) — the sheet is read on the shop floor.
 */

import type { TFunction } from 'i18next'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatDateDe } from '../formatDate'
import { orderService } from '../../services/orderService'
import { fileService } from '../../services/fileService'
import { productService } from '../../services/productService'
import { stampService } from '../../services/stampService'
import { glossaryLabel, type GlossaryGroup } from '../../i18n/glossary'
import type { en } from '../../i18n/locales/en'
import { productTypeLabel } from '../productTypeLabels'
import { departmentLabel } from '../departmentLabels'
import { specOptionLabel } from '../products/specOptions'
import { resolveEffectiveProduct } from '../productShared'
import type { OrderDetailRow, Priority } from '../../types/database'
import type { ChildTable, LoadedProduct, TextileDesignRow, TextileGarmentLineRow } from '../../types/product'
import type { Tables } from '../../types/supabase'

type PdfDoc = jsPDF & { lastAutoTable?: { finalY: number } }

/** Spec columns that name a row in another table — printed as the name, not the id. */
const MODEL_REFERENCE_KEYS = ['model_id', 'pad_variant_id'] as const

/** Every spec column of every product type. */
type SpecColumn = Exclude<{ [Table in ChildTable]: keyof Tables<Table> }[ChildTable], 'product_id'>

/** A field's name on its form; the two that are filled in (`dimensions`, `otherOf`) name no column by themselves. */
type FieldWord = Exclude<keyof typeof en.productForms.field, 'dimensions' | 'otherOf'>

/** The text a column is labelled with, or the column whose "Other" this one's free text belongs to. */
type SpecLabel = `productForms.field.${FieldWord}` | `productionSheet.${'widthMm' | 'heightMm' | 'pad'}` | 'glossary.term.model' | { otherOf: SpecColumn }

/** How the sheet labels each spec column — as its form does. A column added without one does not compile. */
const SPEC_LABELS: Record<SpecColumn, SpecLabel> = {
  width: 'productionSheet.widthMm',
  height: 'productionSheet.heightMm',
  format: 'productForms.field.format',
  material: 'productForms.field.material',
  material_other: 'productForms.field.materialOther',
  material_free_text: 'productForms.field.material',
  laminate: 'productForms.field.laminate',
  round_corners: 'productForms.field.roundCorners',
  description: 'productForms.field.description',
  color: 'productForms.field.color',
  color_other: 'productForms.field.colorOther',
  production_path: 'productForms.field.productionPath',
  color_mode: 'productForms.field.colorMode',
  fold_type: 'productForms.field.foldType',
  page_count: 'productForms.field.pageCount',
  full_bleed: 'productForms.field.fullBleed',
  orientation: 'productForms.field.orientation',
  cc_material: 'productForms.field.ccMaterial',
  cc_material_other: { otherOf: 'cc_material' },
  offset_type: 'productForms.field.offsetType',
  offset_weight: 'productForms.field.offsetWeight',
  offset_finish: 'productForms.field.offsetFinish',
  special_paper: 'productForms.field.specialPaper',
  special_paper_other: 'productForms.field.specialPaperOther',
  lamination_finish: 'productForms.field.laminationFinish',
  lamination_sides: 'productForms.field.laminationSides',
  recycling_weight: 'productForms.field.recyclingWeight',
  cover_material: 'productForms.field.coverMaterial',
  cover_material_other: { otherOf: 'cover_material' },
  inner_material: 'productForms.field.innerMaterial',
  inner_material_other: { otherOf: 'inner_material' },
  binding: 'productForms.field.binding',
  cover_weight: 'productForms.field.coverWeight',
  cover_finish: 'productForms.field.coverFinish',
  inner_weight: 'productForms.field.innerWeight',
  inner_finish: 'productForms.field.innerFinish',
  film_laminated: 'productForms.field.filmLaminated',
  multiloft_color: 'productForms.field.multiloftColor',
  binding_type: 'productForms.field.bindingType',
  binding_color: 'productForms.field.bindingColor',
  hardcover_print: 'productForms.field.hardcoverPrint',
  hardcover_cover: 'productForms.field.hardcoverCover',
  punching: 'productForms.field.punching',
  staple: 'productForms.field.staple',
  material_variant: 'productForms.field.materialVariant',
  contour_cut: 'productForms.field.contourCut',
  output: 'productForms.field.output',
  print_side: 'productForms.field.printSide',
  acrylic_print_direction: 'productForms.field.acrylicPrintDirection',
  drill_holes: 'productForms.field.drillHoles',
  drill_hole_diameter: 'productForms.field.drillHoleDiameter',
  drill_hole_position: 'productForms.field.drillHolePosition',
  hem: 'productForms.field.hem',
  hem_sides: 'productForms.field.hemSides',
  eyelets: 'productForms.field.eyelets',
  eyelet_detail: 'productForms.field.eyeletDetail',
  rollup_system: 'productForms.field.rollupSystem',
  rollup_width: 'productForms.field.width',
  vehicle_make: 'productForms.field.vehicleMake',
  vehicle_model: 'productForms.field.vehicleModel',
  area_sides: 'productForms.field.areaSides',
  area_front: 'productForms.field.areaFront',
  area_rear: 'productForms.field.areaRear',
  installation: 'productForms.field.installation',
  existing_wrap: 'productForms.field.existingWrap',
  installation_date: 'productForms.field.installationDate',
  model_id: 'glossary.term.model',
  pad_variant_id: 'productionSheet.pad',
  ink_type: 'productForms.field.inkType',
  pad_size: 'productForms.field.padSize',
  pad_article_number: 'productForms.field.padArticleNumber',
  self_adhesive: 'productForms.field.selfAdhesive',
  motif: 'productForms.field.motif',
  origin: 'productForms.field.origin',
}

/** A column's label. One this version does not know reads as it is stored. */
function specLabel(t: TFunction, column: string): string {
  if (!Object.hasOwn(SPEC_LABELS, column)) return column
  const label = SPEC_LABELS[column as SpecColumn]
  return typeof label === 'string' ? t(label) : t('productForms.field.otherOf', { field: specLabel(t, label.otherOf) })
}

function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === ''
}

function valueAsString(t: TFunction, value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'boolean') return value ? t('shared.answer.yes') : t('shared.answer.no')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function normalizeFileNameSegment(input: string): string {
  let result = input.trim()
  const umlautReplacements = [
    ['ä', 'ae'],
    ['ö', 'oe'],
    ['ü', 'ue'],
    ['ß', 'ss'],
    ['Ä', 'ae'],
    ['Ö', 'oe'],
    ['Ü', 'ue'],
  ] as const
  for (const [from, to] of umlautReplacements) {
    result = result.split(from).join(to)
  }
  result = result.toLowerCase()
  result = result.replace(/\s+/g, '_')
  result = result.replace(/[^a-z0-9_-]/g, '')
  return result
}

function yearMonth(isoDate: string | null | undefined): string {
  if (!isoDate) return '0000-00'
  const match = isoDate.match(/^(\d{4})-(\d{2})/)
  if (match) return `${match[1]}-${match[2]}`
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '0000-00'
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

/**
 * The product number already carries the order number, the department and the
 * per-department counter, so it identifies the sheet on its own.
 */
function buildFileName({
  customerName,
  unnamedCustomer,
  deadline,
  createdAt,
  productNumber,
}: {
  customerName: string
  /** Stands for a customer whose name has no letter a file name keeps. */
  unnamedCustomer: string
  deadline: string | null
  createdAt: string
  productNumber: string
}): string {
  const customerSegment = normalizeFileNameSegment(customerName) || normalizeFileNameSegment(unnamedCustomer)
  const productSegment =
    normalizeFileNameSegment(productNumber) || productNumber.toLowerCase().replace(/\s+/g, '_')
  return `${customerSegment}_${yearMonth(deadline ?? createdAt)}_${productSegment}.pdf`
}

/**
 * The effective priority always resolves, but the column it resolves from is
 * nullable. Plain words, no symbol: the sheet prints in Helvetica's WinAnsi
 * encoding, which has no glyph for a lightning bolt.
 */
function formatPriority(t: TFunction, priority: Priority | null): string {
  return priority === 'HIGH' ? t('productionSheet.highPriority') : t('glossary.priority.NORMAL')
}

function addText(
  doc: jsPDF,
  text: string,
  xPos: number,
  yPos: number,
  lineHeightMm: number,
  opts?: { align?: 'left' | 'center' | 'right' | 'justify'; maxWidth?: number },
): number {
  doc.text(text, xPos, yPos, opts)
  return yPos + lineHeightMm
}

function checkNewPage(doc: jsPDF, cursorY: number, required = 20): number {
  if (cursorY + required > 277) {
    doc.addPage()
    return 15
  }
  return cursorY
}

/**
 * The spec rows of a single-child product: its quantity, then every set column
 * of its typed child row, with the model references already resolved to names
 * and a value picked from a list printed as the word its form shows.
 * Columns the type leaves empty are left out — a sheet states what was ordered,
 * not which fields the table has.
 */
function specRows(t: TFunction, product: LoadedProduct, modelNamesById: Map<string, string>): string[][] {
  const rows: string[][] = []
  if (product.quantity != null) rows.push([t('glossary.term.quantity'), String(product.quantity)])
  if (!('child' in product)) return rows

  for (const [key, value] of Object.entries(product.child as Record<string, unknown>)) {
    if (key === 'product_id' || isEmpty(value)) continue
    const resolved = MODEL_REFERENCE_KEYS.includes(key as (typeof MODEL_REFERENCE_KEYS)[number])
      ? modelNamesById.get(String(value)) ?? String(value)
      : specOptionLabel(t, product.type, key, value) ?? valueAsString(t, value)
    rows.push([specLabel(t, key), resolved])
  }
  return rows
}

/** Every `stamp_models` id a product's spec points at (the model itself and its pad). */
function modelReferenceIds(product: LoadedProduct): string[] {
  if (!('child' in product)) return []
  const child = product.child as Record<string, unknown>
  return MODEL_REFERENCE_KEYS.map(key => child[key]).filter(
    (value): value is string => typeof value === 'string' && value !== '',
  )
}

/** The word for a stored value, a dash for none. */
function wordOrDash(t: TFunction, group: GlossaryGroup, value: string | null): string {
  return value ? glossaryLabel(t, group, value) : '—'
}

/** A garment line as the floor reads it: brand, model and colour are stored on the line itself. */
function garmentRow(t: TFunction, line: TextileGarmentLineRow): string[] {
  return [
    [line.brand, line.model].filter(Boolean).join(' ') || '—',
    wordOrDash(t, 'garmentType', line.garment_type),
    line.color ?? '—',
    line.size ?? '—',
    // Short forms: the "Supplied by" header already says what they answer.
    line.origin === 'CUSTOMER_SUPPLIED' ? t('productionSheet.byCustomer') : t('productionSheet.byShop'),
    String(line.quantity),
  ]
}

/** A design row: the file's design or the typed text, and how it is applied. */
function designRow(t: TFunction, design: TextileDesignRow, fileNamesById: Map<string, string>): string[] {
  const what =
    design.type === 'TEXT'
      ? `${t('shared.log.quote', { text: design.content ?? '' })}${design.font_name ? ` · ${design.font_name}` : ''}`
      : (design.file_id && fileNamesById.get(design.file_id)) || t('glossary.term.file')
  return [
    what,
    wordOrDash(t, 'designPlacement', design.placement),
    wordOrDash(t, 'designSize', design.size),
    design.print_method ?? '—',
    design.color ?? '—',
  ]
}

const TABLE_STYLES = {
  styles: { fontSize: 8, cellPadding: 2 },
  headStyles: { fillColor: [60, 60, 60] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
  alternateRowStyles: { fillColor: [245, 245, 245] as [number, number, number] },
}

/** Everything the sheet prints, already resolved — the renderer reads nothing else. */
type ProductionSheetData = {
  order: OrderDetailRow
  product: LoadedProduct
  /** `stamp_models.id` → its name, for the spec's model references. */
  modelNamesById: Map<string, string>
  /** `files.id` → its display name, for a textile batch's FILE designs. */
  fileNamesById: Map<string, string>
  /** The texts of the language the sheet is printed in. */
  t: TFunction
}

/**
 * Lay the sheet out and return the document with the file name it should be
 * saved under. Pure: every lookup it needs is already in
 * {@link ProductionSheetData}.
 */
function renderProductionSheet({
  order,
  product,
  modelNamesById,
  fileNamesById,
  t,
}: ProductionSheetData): { doc: jsPDF; fileName: string } {
  const effective = resolveEffectiveProduct(product, order)
  const customer = order.customers
  const customerDisplayName = customer?.name?.trim() ? customer.name.trim() : t('productionSheet.unknownCustomer')

  const fileName = buildFileName({
    customerName: customerDisplayName,
    unnamedCustomer: t('glossary.term.customer'),
    deadline: effective.deadline,
    createdAt: order.created_at,
    productNumber: product.product_number,
  })

  const marginLeft = 15
  const marginRight = 15
  const marginTop = 15
  const rightColumnX = 120

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  let cursorY = marginTop

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(0)
  cursorY = addText(doc, product.product_number, marginLeft, cursorY, 7)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(80)
  cursorY = addText(
    doc,
    `${departmentLabel(t, product.department)} · ${productTypeLabel(t, product.type)}`,
    marginLeft,
    cursorY,
    6,
  )
  doc.setTextColor(0)

  doc.setDrawColor(60)
  doc.line(marginLeft, cursorY, 210 - marginRight, cursorY)
  cursorY += 5

  let leftColumnY = cursorY
  let rightColumnY = cursorY

  doc.setFontSize(8)
  doc.setTextColor(120)
  leftColumnY = addText(doc, t('glossary.term.customer'), marginLeft, leftColumnY, 4)
  doc.setTextColor(0)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  leftColumnY = addText(doc, customerDisplayName, marginLeft, leftColumnY, 5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)

  if (customer?.street || customer?.house_number) {
    const streetLine = [customer.street, customer.house_number].filter(Boolean).join(' ')
    leftColumnY = addText(doc, streetLine, marginLeft, leftColumnY, 5)
  }
  if (customer?.postal_code || customer?.city) {
    const cityLine = [customer.postal_code, customer.city].filter(Boolean).join(' ')
    if (cityLine) leftColumnY = addText(doc, cityLine, marginLeft, leftColumnY, 5)
  }
  if (customer?.email) leftColumnY = addText(doc, customer.email, marginLeft, leftColumnY, 5)
  if (customer?.phone) leftColumnY = addText(doc, customer.phone, marginLeft, leftColumnY, 5)

  // The product's effective values: its own override, else the order's.
  doc.setFontSize(10)
  doc.setTextColor(0)
  rightColumnY = addText(doc, `${t('glossary.term.deadline')}    ${formatDateDe(effective.deadline)}`, rightColumnX, rightColumnY, 5)
  rightColumnY = addText(doc, `${t('glossary.term.delivery')}    ${wordOrDash(t, 'delivery', effective.delivery)}`, rightColumnX, rightColumnY, 5)
  rightColumnY = addText(doc, `${t('glossary.term.priority')}    ${formatPriority(t, effective.priority)}`, rightColumnX, rightColumnY, 5)
  rightColumnY = addText(doc, `${t('glossary.term.order')}    ${order.order_number}`, rightColumnX, rightColumnY, 5)
  rightColumnY = addText(doc, `${t('productionSheet.created')}    ${formatDateDe(order.created_at)}`, rightColumnX, rightColumnY, 5)

  cursorY = Math.max(leftColumnY, rightColumnY) + 8

  doc.setDrawColor(60)
  doc.line(marginLeft, cursorY, 210 - marginRight, cursorY)
  cursorY += 5

  const sectionHeading = (heading: string, trailing?: string): void => {
    cursorY = checkNewPage(doc, cursorY, 30)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    addText(doc, heading, marginLeft, cursorY, 0)
    if (trailing) {
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(120)
      doc.text(trailing, 210 - marginRight, cursorY, { align: 'right' })
      doc.setTextColor(0)
    }
    cursorY += 6
    doc.setFont('helvetica', 'normal')
  }

  const addTable = (head: string[], body: string[][]): void => {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginLeft, right: marginRight },
      head: [head],
      body,
      ...TABLE_STYLES,
    })
    cursorY = ((doc as PdfDoc).lastAutoTable?.finalY ?? cursorY) + 8
  }

  if ('garments' in product) {
    const pieces = product.garments.reduce((sum, line) => sum + line.quantity, 0)
    sectionHeading(t('productForms.garments.title'), t('productionSheet.pieces', { count: pieces }))
    if (product.garments.length > 0) {
      addTable(
        [
          t('glossary.term.model'),
          t('productionSheet.garmentType'),
          t('productForms.field.color'),
          t('productForms.garments.size'),
          t('productionSheet.suppliedBy'),
          t('productForms.garments.quantityShort'),
        ],
        product.garments.map(line => garmentRow(t, line)),
      )
    } else {
      cursorY = addText(doc, t('productionSheet.noGarments'), marginLeft, cursorY, 8)
    }

    sectionHeading(t('productForms.designs.title'))
    if (product.designs.length > 0) {
      addTable(
        [
          t('glossary.term.design'),
          t('glossary.term.placement'),
          t('productForms.garments.size'),
          t('productForms.designs.printMethod'),
          t('productForms.field.color'),
        ],
        product.designs.map(design => designRow(t, design, fileNamesById)),
      )
    } else {
      cursorY = addText(doc, t('productionSheet.noDesigns'), marginLeft, cursorY, 8)
    }
  } else {
    const rows = specRows(t, product, modelNamesById)
    if (rows.length > 0) {
      sectionHeading(t('productionSheet.specification'))
      addTable([t('productionSheet.field'), t('productionSheet.value')], rows)
    }
  }

  if (product.notes?.trim()) {
    sectionHeading(t('glossary.term.notes'))
    doc.setFontSize(10)
    const lines = doc.splitTextToSize(product.notes.trim(), 210 - marginLeft - marginRight)
    for (const line of lines) {
      cursorY = checkNewPage(doc, cursorY, 10)
      cursorY = addText(doc, line, marginLeft, cursorY, 5)
    }
  }

  const totalPages = doc.getNumberOfPages()
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(t('productionSheet.page', { page, total: totalPages }), 210 - marginRight, 290, { align: 'right' })
  }

  return { doc, fileName }
}

/**
 * Load one product's sheet data and download it. Returns `false` on any failure
 * (missing rows included) so the caller can show one toast; the cause goes to
 * the console.
 */
export async function generateAndDownloadProductionSheet(
  productId: string,
  orderId: string,
  t: TFunction,
): Promise<boolean> {
  try {
    const [order, product] = await Promise.all([
      orderService.getOrderById(orderId),
      productService.getLoadedById(productId),
    ])
    if (!order || !product) return false

    // Only a stamp spec references a model, and only a textile batch names a
    // file, so most products skip both round trips.
    const referencedModelIds = modelReferenceIds(product)
    const models =
      referencedModelIds.length > 0
        ? await stampService.getStampModelStocksByIds(referencedModelIds)
        : []
    const designFiles =
      'designs' in product && product.designs.some(design => design.type === 'FILE')
        ? await fileService.getFilesByOrderId(order.id)
        : []

    const { doc, fileName } = renderProductionSheet({
      order,
      product,
      modelNamesById: new Map(models.map(model => [model.id, model.name])),
      fileNamesById: new Map(designFiles.map(file => [file.id, file.display_name])),
      t,
    })
    doc.save(fileName)
    return true
  } catch (error) {
    console.error(error)
    return false
  }
}
