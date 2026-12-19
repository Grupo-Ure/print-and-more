/** OTHER department form (single type). */

import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import { useSaveProduct } from '../../../queries/productQueries'
import type { ProductChildInsert, ProductWriteInput } from '../../../types/product'
import { strOut, qtyOut } from '../../../lib/products/schemas/_shared'
import { validateProduct } from '../../../lib/products/registry'
import { useToast } from '../../Toast'
import { valuesFromProduct, type FormValues, type ProductFormProps } from './shared'
import { FilePickerField, FormActions, FormShell, QuantityField, TextareaField } from './fields'
import { useWording } from '../../../i18n/useWording'
import { failureMessage } from '../../../lib/failureMessage'

function buildChild(values: FormValues): ProductChildInsert {
  return { description: strOut(values.description) } as ProductChildInsert
}

export function OtherForm({ orderId, department, product, orderFiles, initialFileIds, sortOrder, onSaved, onCancel }: ProductFormProps) {
  const { t } = useWording()
  const saveProduct = useSaveProduct()
  const { showError } = useToast()
  const [fileIds, setFileIds] = useState<string[]>(initialFileIds)

  const form = useForm({
    defaultValues: { description: '', quantity: '', ...valuesFromProduct(product) } as FormValues,
    onSubmit: ({ value }) => {
      if (Object.keys(validateProduct('OTHER', value)).length > 0) return
      const input: ProductWriteInput = {
        ...(product ? { id: product.id } : {}),
        order_id: orderId,
        department,
        type: 'OTHER',
        quantity: qtyOut(value.quantity),
        notes: null,
        sort_order: sortOrder,
        child: buildChild(value),
      }
      saveProduct.mutate(
        { input, fileIds, orderId },
        { onSuccess: ({ products, productId }) => onSaved(products, productId), onError: error => showError(failureMessage(error, t(product ? 'productForms.failed.save' : 'productForms.failed.add'))) },
      )
    },
  })

  return (
    <FormShell onSubmit={() => void form.handleSubmit()}>
      <form.Subscribe selector={s => s.values}>
        {values => {
          const errors = validateProduct('OTHER', values)
          return (
            <>
              <form.Field name="description">
                {field => <TextareaField field={field} label={t('productForms.field.descriptionOrContent')} error={errors.description} />}
              </form.Field>

              <form.Field name="quantity">
                {field => <QuantityField field={field} label={t('productForms.field.quantityOptional')} error={errors.quantity} hint={t('productForms.field.quantityHint')} />}
              </form.Field>

              <FilePickerField orderId={orderId} value={fileIds} onChange={setFileIds} orderFiles={orderFiles} />

              <FormActions submitting={saveProduct.isPending} editing={!!product} onCancel={onCancel} />
            </>
          )
        }}
      </form.Subscribe>
    </FormShell>
  )
}
