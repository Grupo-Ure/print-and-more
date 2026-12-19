/** LFP (large-format print) department forms (8 types). */

import { useForm } from '@tanstack/react-form'
import { validateProduct } from '../../../lib/products/registry'
import {
  stickerToChild,
  signUvToChild,
  signFoilToChild,
  foilPlotterToChild,
  bannerToChild,
  rollupToChild,
  vehicleLetteringToChild,
  otherLfpToChild,
} from '../../../lib/products/schemas/lfp'
import {
  ACRYLIC_PRINT_DIRECTION_OPTIONS,
  BANNER_MATERIAL_OPTIONS,
  BOARD_MATERIAL_OPTIONS,
  CONTOUR_CUT_OPTIONS,
  FOIL_PLOTTER_MATERIAL_OPTIONS,
  INSTALLATION_OPTIONS,
  LFP_LAMINATE_OPTIONS,
  OUTPUT_OPTIONS,
  PRINT_SIDE_OPTIONS,
  ROLLUP_MATERIAL_OPTIONS,
  ROLLUP_SYSTEM_OPTIONS,
  ROLLUP_WIDTH_OPTIONS,
  STICKER_MATERIAL_OPTIONS,
  STICKER_VARIANT_OPTIONS,
} from '../../../lib/products/specOptions'
import { useWording } from '../../../i18n/useWording'
import { useProductSubmit, valuesFromProduct, type FormValues, type ProductFormProps } from './shared'
import {
  BooleanField,
  DateField,
  DimensionFields,
  FilePickerField,
  FormActions,
  FormShell,
  QuantityField,
  SelectField,
  TextareaField,
  TextField,
} from './fields'

// ---------------------------------------------------------------------------
// STICKER
// ---------------------------------------------------------------------------

export function StickerForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'STICKER', stickerToChild)
  const form = useForm({
    defaultValues: { material: '', material_variant: '', contour_cut: '', laminate: '', output: '', width: '', height: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('STICKER', values)
          return (
            <>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={STICKER_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              {values.material === '3551' && (
                <form.Field name="material_variant">{f => <SelectField field={f} label={t('productForms.field.materialVariant')} options={STICKER_VARIANT_OPTIONS} error={errors.material_variant} />}</form.Field>
              )}
              <form.Field name="contour_cut">{f => <SelectField field={f} label={t('productForms.field.contourCut')} options={CONTOUR_CUT_OPTIONS} error={errors.contour_cut} />}</form.Field>
              <form.Field name="laminate">{f => <SelectField field={f} label={t('productForms.field.laminate')} options={LFP_LAMINATE_OPTIONS} error={errors.laminate} />}</form.Field>
              <form.Field name="output">{f => <SelectField field={f} label={t('productForms.field.output')} options={OUTPUT_OPTIONS} error={errors.output} />}</form.Field>
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format} />}</form.Field>}</form.Field>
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
// SIGN_UV
// ---------------------------------------------------------------------------

export function SignUvForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'SIGN_UV', signUvToChild)
  const form = useForm({
    defaultValues: { material: '', print_side: '', acrylic_print_direction: '', round_corners: null, drill_holes: null, drill_hole_diameter: '', drill_hole_position: '', width: '', height: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('SIGN_UV', values)
          return (
            <>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={BOARD_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              <form.Field name="print_side">{f => <SelectField field={f} label={t('productForms.field.printSide')} options={PRINT_SIDE_OPTIONS} error={errors.print_side} />}</form.Field>
              {values.material === 'ACRYLGLAS' && (
                <form.Field name="acrylic_print_direction">{f => <SelectField field={f} label={t('productForms.field.acrylicPrintDirection')} options={ACRYLIC_PRINT_DIRECTION_OPTIONS} error={errors.acrylic_print_direction} />}</form.Field>
              )}
              <form.Field name="round_corners">{f => <BooleanField field={f} label={t('productForms.field.roundCorners')} error={errors.round_corners} />}</form.Field>
              <form.Field name="drill_holes">{f => <BooleanField field={f} label={t('productForms.field.drillHoles')} error={errors.drill_holes} />}</form.Field>
              {values.drill_holes === true && (
                <>
                  <form.Field name="drill_hole_diameter">{f => <TextField field={f} label={t('productForms.field.drillHoleDiameter')} error={errors.drill_hole_diameter} />}</form.Field>
                  <form.Field name="drill_hole_position">{f => <TextField field={f} label={t('productForms.field.drillHolePosition')} error={errors.drill_hole_position} />}</form.Field>
                </>
              )}
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format} />}</form.Field>}</form.Field>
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
// SIGN_FOIL
// ---------------------------------------------------------------------------

export function SignFoilForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'SIGN_FOIL', signFoilToChild)
  const form = useForm({
    defaultValues: { material: '', print_side: '', laminate: '', round_corners: null, drill_holes: null, drill_hole_diameter: '', drill_hole_position: '', width: '', height: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('SIGN_FOIL', values)
          return (
            <>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={BOARD_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              <form.Field name="print_side">{f => <SelectField field={f} label={t('productForms.field.printSide')} options={PRINT_SIDE_OPTIONS} error={errors.print_side} />}</form.Field>
              <form.Field name="laminate">{f => <SelectField field={f} label={t('productForms.field.laminate')} options={LFP_LAMINATE_OPTIONS} error={errors.laminate} />}</form.Field>
              <form.Field name="round_corners">{f => <BooleanField field={f} label={t('productForms.field.roundCorners')} error={errors.round_corners} />}</form.Field>
              <form.Field name="drill_holes">{f => <BooleanField field={f} label={t('productForms.field.drillHoles')} error={errors.drill_holes} />}</form.Field>
              {values.drill_holes === true && (
                <>
                  <form.Field name="drill_hole_diameter">{f => <TextField field={f} label={t('productForms.field.drillHoleDiameter')} error={errors.drill_hole_diameter} />}</form.Field>
                  <form.Field name="drill_hole_position">{f => <TextField field={f} label={t('productForms.field.drillHolePosition')} error={errors.drill_hole_position} />}</form.Field>
                </>
              )}
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format} />}</form.Field>}</form.Field>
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
// FOIL_PLOTTER
// ---------------------------------------------------------------------------

export function FoilPlotterForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'FOIL_PLOTTER', foilPlotterToChild)
  const form = useForm({
    defaultValues: { material: '', output: '', width: '', height: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('FOIL_PLOTTER', values)
          return (
            <>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={FOIL_PLOTTER_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              <form.Field name="output">{f => <SelectField field={f} label={t('productForms.field.output')} options={OUTPUT_OPTIONS} error={errors.output} />}</form.Field>
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format} />}</form.Field>}</form.Field>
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
// BANNER — material BAUZAUNBANNER auto-fills width/height/hem/eyelets.
// ---------------------------------------------------------------------------

export function BannerForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'BANNER', bannerToChild)
  const form = useForm({
    defaultValues: { material: '', width: '', height: '', hem: null, hem_sides: '', eyelets: null, eyelet_detail: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('BANNER', values)
          return (
            <>
              <form.Field
                name="material"
                listeners={{
                  onChange: ({ value }) => {
                    if (value === 'BAUZAUNBANNER') {
                      form.setFieldValue('width', '3400')
                      form.setFieldValue('height', '1730')
                      form.setFieldValue('hem', true)
                      form.setFieldValue('eyelets', true)
                    }
                  },
                }}
              >
                {f => <SelectField field={f} label={t('productForms.field.material')} options={BANNER_MATERIAL_OPTIONS} error={errors.material} />}
              </form.Field>
              <form.Field name="width">{wf => <form.Field name="height">{hf => <DimensionFields widthField={wf} heightField={hf} formatError={errors.format} />}</form.Field>}</form.Field>
              <form.Field name="hem">{f => <BooleanField field={f} label={t('productForms.field.hem')} error={errors.hem} />}</form.Field>
              {values.hem === true && (
                <form.Field name="hem_sides">{f => <TextField field={f} label={t('productForms.field.hemSides')} error={errors.hem_sides} />}</form.Field>
              )}
              <form.Field name="eyelets">{f => <BooleanField field={f} label={t('productForms.field.eyelets')} error={errors.eyelets} />}</form.Field>
              {values.eyelets === true && (
                <form.Field name="eyelet_detail">{f => <TextField field={f} label={t('productForms.field.eyeletDetail')} error={errors.eyelet_detail} />}</form.Field>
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
// ROLLUP
// ---------------------------------------------------------------------------

export function RollupForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'ROLLUP', rollupToChild)
  const form = useForm({
    defaultValues: { material: '', rollup_system: '', rollup_width: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('ROLLUP', values)
          return (
            <>
              <form.Field name="material">{f => <SelectField field={f} label={t('productForms.field.material')} options={ROLLUP_MATERIAL_OPTIONS} error={errors.material} />}</form.Field>
              <form.Field name="rollup_system">{f => <SelectField field={f} label={t('productForms.field.rollupSystem')} options={ROLLUP_SYSTEM_OPTIONS} error={errors.rollup_system} />}</form.Field>
              <form.Field name="rollup_width">{f => <SelectField field={f} label={t('productForms.field.width')} options={ROLLUP_WIDTH_OPTIONS} error={errors.rollup_width} />}</form.Field>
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
// VEHICLE_LETTERING — installation MIT reveals existing_wrap + date.
// ---------------------------------------------------------------------------

export function VehicleLetteringForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'VEHICLE_LETTERING', vehicleLetteringToChild)
  const form = useForm({
    defaultValues: { vehicle_make: '', vehicle_model: '', area_sides: null, area_front: null, area_rear: null, installation: '', existing_wrap: null, installation_date: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('VEHICLE_LETTERING', values)
          return (
            <>
              <form.Field name="vehicle_make">{f => <TextField field={f} label={t('productForms.field.vehicleMake')} error={errors.vehicle_make} />}</form.Field>
              <form.Field name="vehicle_model">{f => <TextField field={f} label={t('productForms.field.vehicleModel')} error={errors.vehicle_model} />}</form.Field>
              <form.Field name="area_sides">{f => <BooleanField field={f} label={t('productForms.field.areaSides')} error={errors.area_sides} />}</form.Field>
              <form.Field name="area_front">{f => <BooleanField field={f} label={t('productForms.field.areaFront')} error={errors.area_front} />}</form.Field>
              <form.Field name="area_rear">{f => <BooleanField field={f} label={t('productForms.field.areaRear')} error={errors.area_rear} />}</form.Field>
              <form.Field name="installation">{f => <SelectField field={f} label={t('productForms.field.installation')} options={INSTALLATION_OPTIONS} error={errors.installation} />}</form.Field>
              {values.installation === 'MIT' && (
                <>
                  <form.Field name="existing_wrap">{f => <BooleanField field={f} label={t('productForms.field.existingWrap')} error={errors.existing_wrap} />}</form.Field>
                  <form.Field name="installation_date">{f => <DateField field={f} label={t('productForms.field.installationDate')} error={errors.installation_date} />}</form.Field>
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
// OTHER_LFP
// ---------------------------------------------------------------------------

export function OtherLfpForm(p: ProductFormProps) {
  const { t } = useWording()
  const { fileIds, setFileIds, submit, submitting } = useProductSubmit(p, 'OTHER_LFP', otherLfpToChild)
  const form = useForm({
    defaultValues: { description: '', quantity: '', ...valuesFromProduct(p.product) } as FormValues,
    onSubmit: ({ value }) => submit(value),
  })
  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('OTHER_LFP', values)
          return (
            <>
              <form.Field name="description">{f => <TextareaField field={f} label={t('productForms.field.description')} error={errors.description} />}</form.Field>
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
