/** CopyShop department forms (7 types). */

import { useForm, type AnyFormApi } from '@tanstack/react-form'
import { validateProduct } from '../../../lib/products/registry'
import {
  posterToChild,
  cardFlyerToChild,
  foldedFlyerToChild,
  brochureToChild,
  businessCardToChild,
  bindingToChild,
  printoutToChild,
} from '../../../lib/products/schemas/copyshop'
import {
  BINDING_COLOR_OPTIONS_BY_TYPE,
  BINDING_FORMAT_OPTIONS,
  BINDING_MATERIAL_OPTIONS,
  BINDING_TYPE_OPTIONS,
  BROCHURE_BINDING_OPTIONS,
  BROCHURE_COVER_WEIGHT_OPTIONS,
  BROCHURE_FINISH_OPTIONS,
  BROCHURE_FORMAT_OPTIONS,
  BROCHURE_INNER_WEIGHT_OPTIONS,
  BUSINESS_CARD_FORMAT_OPTIONS,
  BUSINESS_CARD_MATERIAL_OPTIONS,
  CARD_FORMAT_OPTIONS,
  CC_MATERIAL_OPTIONS,
  COPY_SHOP_LAMINATE_OPTIONS,
  FOLD_FORMAT_OPTIONS,
  FOLD_TYPE_OPTIONS,
  LAMINATION_FINISH_OPTIONS,
  LAMINATION_SIDES_OPTIONS,
  MULTILOFT_COLOR_OPTIONS,
  OFFSET_OFFSET_WEIGHT_OPTIONS,
  OFFSET_STANDARD_FINISH_OPTIONS,
  OFFSET_STANDARD_WEIGHT_OPTIONS,
  OFFSET_TYPE_OPTIONS,
  ORIENTATION_OPTIONS,
  POSTER_FORMAT_OPTIONS,
  POSTER_MATERIAL_OPTIONS,
  PRINTOUT_FORMAT_OPTIONS,
  PRINTOUT_MATERIAL_OPTIONS,
  PRODUCTION_PATH_OPTIONS,
  PUNCHING_OPTIONS,
  RECYCLING_WEIGHT_OPTIONS,
  SPECIAL_PAPER_OPTIONS,
  colorModeOptions,
} from '../../../lib/products/specOptions'
import { CARD_DIN, FOLD_DIN, BROCHURE_DIN } from '../../../lib/copyshop/dinCfbFormats'
import { useWording } from '../../../i18n/useWording'
import { useProductSubmit, valuesFromProduct, type FormValues, type ProductFormProps } from './shared'
import { BooleanField, DimensionFields, FilePickerField, FormActions, FormShell, QuantityField, SelectField, TextField } from './fields'

type DinTable = Record<string, { b: number; h: number }>

const POSTER_DIN: DinTable = { A4: { b: 210, h: 297 }, A3: { b: 297, h: 420 }, A2: { b: 420, h: 594 }, A1: { b: 594, h: 841 }, A0: { b: 841, h: 1189 } }

// Material fields reset when the production path changes.
const CARD_FOLD_RESET = ['cc_material', 'cc_material_other', 'offset_type', 'offset_weight', 'offset_finish', 'special_paper', 'special_paper_other', 'lamination_finish', 'lamination_sides', 'recycling_weight']
const BROCHURE_RESET = [...CARD_FOLD_RESET, 'cover_material', 'cover_material_other', 'inner_material', 'inner_material_other', 'binding', 'cover_weight', 'cover_finish', 'inner_weight', 'inner_finish']

/** Auto-fill width/height from a DIN table when a non-FREI format is picked. */
function dinFill(form: AnyFormApi, table: DinTable) {
  return ({ value }: { value: unknown }) => {
    const f = String(value ?? '')
    if (f && f !== 'FREI' && table[f]) {
      form.setFieldValue('width', table[f].b)
      form.setFieldValue('height', table[f].h)
    }
  }
}

const resetKeys = (form: AnyFormApi, keys: string[]) => () => keys.forEach(k => form.setFieldValue(k, ''))

// ---------------------------------------------------------------------------
// POSTER
// ---------------------------------------------------------------------------

export function PosterForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'POSTER', posterToChild)
  const form = useForm({
    defaultValues: { format: '', material: '', laminate: '', width: '', height: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('POSTER', values)
          return (
            <>
              <form.Field name="format" listeners={{ onChange: dinFill(form, POSTER_DIN) }}>{f => <SelectField field={f} label={t('productForms.field.format')} options={POSTER_FORMAT_OPTIONS} error={errors.format} />}</form.Field>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={POSTER_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              <form.Field name="laminate">{f => <SelectField field={f} label={t('productForms.field.laminate')} options={COPY_SHOP_LAMINATE_OPTIONS} error={errors.laminate} />}</form.Field>
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format_masse} />}</form.Field>}</form.Field>
              <form.Field name="quantity">{f => <QuantityField field={f} error={errors.quantity} />}</form.Field>
              <FilePickerField orderId={p.orderId} value={fileIds} onChange={setFileIds} orderFiles={p.orderFiles} />
              <FormActions submitting={submitting} editing={!!p.product} onCancel={p.onCancel} />
            </>
          )
        }}
      </form.Subscribe>
    </FormShell>
  )
}

// ---------------------------------------------------------------------------
// CARD_FLYER / FOLDED_FLYER — shared body. The MaterialCC / MaterialOffset field
// groups are inline closures (they close over the typed `form`).
// ---------------------------------------------------------------------------

function CardFoldForm(p: ProductFormProps & { type: 'CARD_FLYER' | 'FOLDED_FLYER'; toChild: typeof cardFlyerToChild }) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, p.type, p.toChild)
  const isFold = p.type === 'FOLDED_FLYER'
  const form = useForm({
    defaultValues: {
      production_path: '', color_mode: '', fold_type: '', format: '', width: '', height: '', page_count: '', full_bleed: null, quantity: '',
      cc_material: '', cc_material_other: '', offset_type: '', offset_weight: '', offset_finish: '', special_paper: '', special_paper_other: '', recycling_weight: '', lamination_finish: '', lamination_sides: '',
      ...valuesFromProduct(p.product),
    } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct(p.type, values)
          const pp = values.production_path
          const cc = (matKey: string, otherKey: string, label: string) => (
            <>
              <form.Field name={matKey}>{f => <SelectField field={f} label={label} options={CC_MATERIAL_OPTIONS} error={errors[matKey]} />}</form.Field>
              {values[matKey] === 'SONSTIGE' && <form.Field name={otherKey}>{f => <TextField field={f} label={t('productForms.field.otherOf', { field: label })} error={errors[otherKey]} />}</form.Field>}
            </>
          )
          const ot = values.offset_type
          const sp = values.special_paper
          const offset = (
            <>
              <form.Field name="offset_type">{f => <SelectField field={f} label={t('productForms.field.offsetType')} options={OFFSET_TYPE_OPTIONS} error={errors.offset_type} />}</form.Field>
              {ot === 'STANDARD' && (
                <>
                  <form.Field name="offset_weight">{f => <SelectField field={f} label={t('productForms.field.offsetWeight')} options={OFFSET_STANDARD_WEIGHT_OPTIONS} error={errors.offset_weight} />}</form.Field>
                  <form.Field name="offset_finish">{f => <SelectField field={f} label={t('productForms.field.offsetFinish')} options={OFFSET_STANDARD_FINISH_OPTIONS} error={errors.offset_finish} />}</form.Field>
                </>
              )}
              {ot === 'OFFSET' && <form.Field name="offset_weight">{f => <SelectField field={f} label={t('productForms.field.offsetWeight')} options={OFFSET_OFFSET_WEIGHT_OPTIONS} error={errors.offset_weight} />}</form.Field>}
              {ot === 'SPEZIAL' && (
                <>
                  <form.Field name="special_paper">{f => <SelectField field={f} label={t('productForms.field.specialPaper')} options={SPECIAL_PAPER_OPTIONS} error={errors.special_paper} />}</form.Field>
                  {sp === '300G_FOLIENKASCHIERT' && (
                    <>
                      <form.Field name="lamination_finish">{f => <SelectField field={f} label={t('productForms.field.laminationFinish')} options={LAMINATION_FINISH_OPTIONS} error={errors.lamination_finish} />}</form.Field>
                      <form.Field name="lamination_sides">{f => <SelectField field={f} label={t('productForms.field.laminationSides')} options={LAMINATION_SIDES_OPTIONS} error={errors.lamination_sides} />}</form.Field>
                    </>
                  )}
                  {sp === 'RECYCLING' && <form.Field name="recycling_weight">{f => <SelectField field={f} label={t('productForms.field.recyclingWeight')} options={RECYCLING_WEIGHT_OPTIONS} error={errors.recycling_weight} />}</form.Field>}
                  {sp === 'SONSTIGE' && <form.Field name="special_paper_other">{f => <TextField field={f} label={t('productForms.field.specialPaperOther')} error={errors.special_paper_other} />}</form.Field>}
                </>
              )}
            </>
          )
          return (
            <>
              <form.Field name="production_path" listeners={{ onChange: resetKeys(form, CARD_FOLD_RESET) }}>{f => <SelectField field={f} label={t('productForms.field.productionPath')} options={PRODUCTION_PATH_OPTIONS} error={errors.production_path} />}</form.Field>
              <form.Field name="color_mode">{f => <SelectField field={f} label={t('productForms.field.colorMode')} options={colorModeOptions(isFold ? ['1_1', '4_4'] : ['1_0', '1_1', '4_0', '4_4'])} error={errors.color_mode} />}</form.Field>
              {isFold && <form.Field name="fold_type">{f => <SelectField field={f} label={t('productForms.field.foldType')} options={FOLD_TYPE_OPTIONS} error={errors.fold_type} />}</form.Field>}
              <form.Field name="format" listeners={{ onChange: dinFill(form, (isFold ? FOLD_DIN : CARD_DIN) as DinTable) }}>{f => <SelectField field={f} label={t('productForms.field.format')} options={isFold ? FOLD_FORMAT_OPTIONS : CARD_FORMAT_OPTIONS} error={errors.format} />}</form.Field>
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format_masse} />}</form.Field>}</form.Field>
              {isFold && <form.Field name="page_count">{f => <TextField field={f} label={t('productForms.field.pageCount')} error={errors.page_count} />}</form.Field>}
              <form.Field name="full_bleed">{f => <BooleanField field={f} label={t('productForms.field.fullBleed')} error={errors.full_bleed} />}</form.Field>
              {pp === 'CC' && cc('cc_material', 'cc_material_other', t('productForms.field.ccMaterial'))}
              {pp === 'OFFSET' && offset}
              <form.Field name="quantity">{f => <QuantityField field={f} error={errors.quantity} />}</form.Field>
              <FilePickerField orderId={p.orderId} value={fileIds} onChange={setFileIds} orderFiles={p.orderFiles} />
              <FormActions submitting={submitting} editing={!!p.product} onCancel={p.onCancel} />
            </>
          )
        }}
      </form.Subscribe>
    </FormShell>
  )
}

export const CardFlyerForm = (p: ProductFormProps) => <CardFoldForm {...p} type="CARD_FLYER" toChild={cardFlyerToChild} />
export const FoldedFlyerForm = (p: ProductFormProps) => <CardFoldForm {...p} type="FOLDED_FLYER" toChild={foldedFlyerToChild} />

// ---------------------------------------------------------------------------
// BROCHURE
// ---------------------------------------------------------------------------

export function BrochureForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'BROCHURE', brochureToChild)
  const form = useForm({
    defaultValues: {
      production_path: '', format: '', width: '', height: '', orientation: '', page_count: '', full_bleed: null, quantity: '',
      cover_material: '', cover_material_other: '', inner_material: '', inner_material_other: '', binding: '', cover_weight: '', cover_finish: '', inner_weight: '', inner_finish: '',
      ...valuesFromProduct(p.product),
    } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('BROCHURE', values)
          const pp = values.production_path
          const cc = (matKey: string, otherKey: string, label: string) => (
            <>
              <form.Field name={matKey}>{f => <SelectField field={f} label={label} options={CC_MATERIAL_OPTIONS} error={errors[matKey]} />}</form.Field>
              {values[matKey] === 'SONSTIGE' && <form.Field name={otherKey}>{f => <TextField field={f} label={t('productForms.field.otherOf', { field: label })} error={errors[otherKey]} />}</form.Field>}
            </>
          )
          return (
            <>
              <form.Field name="production_path" listeners={{ onChange: resetKeys(form, BROCHURE_RESET) }}>{f => <SelectField field={f} label={t('productForms.field.productionPath')} options={PRODUCTION_PATH_OPTIONS} error={errors.production_path} />}</form.Field>
              <form.Field name="format" listeners={{ onChange: dinFill(form, BROCHURE_DIN as DinTable) }}>{f => <SelectField field={f} label={t('productForms.field.format')} options={BROCHURE_FORMAT_OPTIONS} error={errors.format} />}</form.Field>
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format_masse} />}</form.Field>}</form.Field>
              <form.Field name="orientation">{f => <SelectField field={f} label={t('productForms.field.orientation')} options={ORIENTATION_OPTIONS} error={errors.orientation ?? errors.brochure_landscape_cc} />}</form.Field>
              <form.Field name="page_count">{f => <TextField field={f} label={t('productForms.field.pageCount')} error={errors.page_count} />}</form.Field>
              <form.Field name="full_bleed">{f => <BooleanField field={f} label={t('productForms.field.fullBleed')} error={errors.full_bleed} />}</form.Field>
              {pp === 'CC' && (
                <>
                  {cc('cover_material', 'cover_material_other', t('productForms.field.coverMaterial'))}
                  {cc('inner_material', 'inner_material_other', t('productForms.field.innerMaterial'))}
                </>
              )}
              {(pp === 'OFFSET' || pp === 'OFFEN') && (
                <>
                  <form.Field name="binding">{f => <SelectField field={f} label={t('productForms.field.binding')} options={BROCHURE_BINDING_OPTIONS} error={errors.binding} />}</form.Field>
                  <form.Field name="cover_weight">{f => <SelectField field={f} label={t('productForms.field.coverWeight')} options={BROCHURE_COVER_WEIGHT_OPTIONS} error={errors.cover_weight} />}</form.Field>
                  <form.Field name="cover_finish">{f => <SelectField field={f} label={t('productForms.field.coverFinish')} options={BROCHURE_FINISH_OPTIONS} error={errors.cover_finish} />}</form.Field>
                  <form.Field name="inner_weight">{f => <SelectField field={f} label={t('productForms.field.innerWeight')} options={BROCHURE_INNER_WEIGHT_OPTIONS} error={errors.inner_weight} />}</form.Field>
                  <form.Field name="inner_finish">{f => <SelectField field={f} label={t('productForms.field.innerFinish')} options={BROCHURE_FINISH_OPTIONS} error={errors.inner_finish} />}</form.Field>
                </>
              )}
              <form.Field name="quantity">{f => <QuantityField field={f} error={errors.quantity} />}</form.Field>
              <FilePickerField orderId={p.orderId} value={fileIds} onChange={setFileIds} orderFiles={p.orderFiles} />
              <FormActions submitting={submitting} editing={!!p.product} onCancel={p.onCancel} />
            </>
          )
        }}
      </form.Subscribe>
    </FormShell>
  )
}

// ---------------------------------------------------------------------------
// BUSINESS_CARD
// ---------------------------------------------------------------------------

export function BusinessCardForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'BUSINESS_CARD', businessCardToChild)
  const form = useForm({
    defaultValues: { material: '', color_mode: '', format: '', width: '', height: '', orientation: '', film_laminated: null, multiloft_color: '', full_bleed: null, quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('BUSINESS_CARD', values)
          return (
            <>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={BUSINESS_CARD_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              <form.Field name="color_mode">{f => <SelectField field={f} label={t('productForms.field.colorMode')} options={colorModeOptions(['4_0', '4_4'])} error={errors.color_mode} />}</form.Field>
              <form.Field name="format">{f => <SelectField field={f} label={t('productForms.field.format')} options={BUSINESS_CARD_FORMAT_OPTIONS} error={errors.format} />}</form.Field>
              {values.format === 'FREI' && <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format_masse} />}</form.Field>}</form.Field>}
              <form.Field name="orientation">{f => <SelectField field={f} label={t('productForms.field.orientation')} options={ORIENTATION_OPTIONS} error={errors.orientation} />}</form.Field>
              {values.material === '350G_OFFSET' && <form.Field name="film_laminated">{f => <BooleanField field={f} label={t('productForms.field.filmLaminated')} error={errors.film_laminated} />}</form.Field>}
              {values.material === 'MULTILOFT' && <form.Field name="multiloft_color">{f => <SelectField field={f} label={t('productForms.field.multiloftColor')} options={MULTILOFT_COLOR_OPTIONS} error={errors.multiloft_color} />}</form.Field>}
              <form.Field name="full_bleed">{f => <BooleanField field={f} label={t('productForms.field.fullBleed')} error={errors.full_bleed} />}</form.Field>
              <form.Field name="quantity">{f => <QuantityField field={f} error={errors.quantity} />}</form.Field>
              <FilePickerField orderId={p.orderId} value={fileIds} onChange={setFileIds} orderFiles={p.orderFiles} />
              <FormActions submitting={submitting} editing={!!p.product} onCancel={p.onCancel} />
            </>
          )
        }}
      </form.Subscribe>
    </FormShell>
  )
}

// ---------------------------------------------------------------------------
// BINDING
// ---------------------------------------------------------------------------

export function BindingForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'BINDING', bindingToChild)
  const form = useForm({
    defaultValues: { material: '', material_other: '', color_mode: '', binding_type: '', binding_color: '', format: '', orientation: '', width: '', height: '', hardcover_print: null, hardcover_cover: '', full_bleed: null, quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('BINDING', values)
          const bt = String(values.binding_type ?? '')
          const isWire = bt === 'WIRE_O' || bt === 'KUNSTSTOFFSPIRALE'
          const isCover = bt === 'SOFTCOVER' || bt === 'HARDCOVER'
          return (
            <>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={BINDING_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              {values.material === 'SONSTIGE' && <form.Field name="material_other">{f => <TextField field={f} label={t('productForms.field.materialOther')} error={errors.material_other} />}</form.Field>}
              <form.Field name="color_mode">{f => <SelectField field={f} label={t('productForms.field.colorMode')} options={colorModeOptions(['1_0', '1_1', '4_0', '4_1'])} error={errors.color_mode} />}</form.Field>
              <form.Field name="binding_type">{f => <SelectField field={f} label={t('productForms.field.bindingType')} options={BINDING_TYPE_OPTIONS} error={errors.binding_type} />}</form.Field>
              <form.Field name="binding_color">{f => <SelectField field={f} label={t('productForms.field.bindingColor')} options={BINDING_COLOR_OPTIONS_BY_TYPE[bt] ?? []} error={errors.binding_color} />}</form.Field>
              {isWire && (
                <>
                  <form.Field name="format">{f => <SelectField field={f} label={t('productForms.field.format')} options={BINDING_FORMAT_OPTIONS} error={errors.format} />}</form.Field>
                  <form.Field name="orientation">{f => <SelectField field={f} label={t('productForms.field.orientation')} options={ORIENTATION_OPTIONS} error={errors.orientation} />}</form.Field>
                  {values.format === 'FREI' && <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format} />}</form.Field>}</form.Field>}
                </>
              )}
              {isCover && (
                <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format} />}</form.Field>}</form.Field>
              )}
              {bt === 'HARDCOVER' && (
                <>
                  <form.Field name="hardcover_print">{f => <BooleanField field={f} label={t('productForms.field.hardcoverPrint')} error={errors.hardcover_print} />}</form.Field>
                  {values.hardcover_print === true && <form.Field name="hardcover_cover">{f => <TextField field={f} label={t('productForms.field.hardcoverCover')} error={errors.hardcover_cover} />}</form.Field>}
                </>
              )}
              <form.Field name="full_bleed">{f => <BooleanField field={f} label={t('productForms.field.fullBleed')} error={errors.full_bleed} />}</form.Field>
              <form.Field name="quantity">{f => <QuantityField field={f} error={errors.quantity} />}</form.Field>
              <FilePickerField orderId={p.orderId} value={fileIds} onChange={setFileIds} orderFiles={p.orderFiles} />
              <FormActions submitting={submitting} editing={!!p.product} onCancel={p.onCancel} />
            </>
          )
        }}
      </form.Subscribe>
    </FormShell>
  )
}

// ---------------------------------------------------------------------------
// PRINTOUT
// ---------------------------------------------------------------------------

export function PrintoutForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'PRINTOUT', printoutToChild)
  const form = useForm({
    defaultValues: { format: '', material: '', material_other: '', color_mode: '', punching: '', staple: null, laminate: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('PRINTOUT', values)
          return (
            <>
              <form.Field name="format">{f => <SelectField field={f} label={t('productForms.field.format')} options={PRINTOUT_FORMAT_OPTIONS} error={errors.format} />}</form.Field>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={PRINTOUT_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              {values.material === 'SONSTIGE' && <form.Field name="material_other">{f => <TextField field={f} label={t('productForms.field.materialOther')} error={errors.material_other} />}</form.Field>}
              <form.Field name="color_mode">{f => <SelectField field={f} label={t('productForms.field.colorMode')} options={colorModeOptions(['1_0', '1_1', '4_0', '4_1'])} error={errors.color_mode} />}</form.Field>
              <form.Field name="punching">{f => <SelectField field={f} label={t('productForms.field.punching')} options={PUNCHING_OPTIONS} error={errors.punching} />}</form.Field>
              <form.Field name="staple">{f => <BooleanField field={f} label={t('productForms.field.staple')} error={errors.staple} />}</form.Field>
              <form.Field name="laminate">{f => <SelectField field={f} label={t('productForms.field.laminate')} options={COPY_SHOP_LAMINATE_OPTIONS} error={errors.laminate} />}</form.Field>
              <form.Field name="quantity">{f => <QuantityField field={f} error={errors.quantity} />}</form.Field>
              <FilePickerField orderId={p.orderId} value={fileIds} onChange={setFileIds} orderFiles={p.orderFiles} />
              <FormActions submitting={submitting} editing={!!p.product} onCancel={p.onCancel} />
            </>
          )
        }}
      </form.Subscribe>
    </FormShell>
  )
}
