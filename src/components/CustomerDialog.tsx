import { useMemo, useState, type ReactNode } from 'react'
import { useForm } from '@tanstack/react-form'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { TEST_IDS } from '@e2e/support/testIds'
import { useUpsertCustomer } from '../queries/customerQueries'
import { formatDateTimeDe } from '../lib/formatDate'
import type { Customer } from '../types/database'
import { useWording } from '../i18n/useWording'
import { describeFailure } from '../lib/failureMessage'

const IDS = TEST_IDS.orders.customerDialog

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer: Customer | null
  onSaved?: (customer: Customer) => void
}

type FormValues = {
  name: string
  email: string
  phone: string
  note: string
  street: string
  house_number: string
  postal_code: string
  city: string
}

function makeDefaults(customer: Customer | null): FormValues {
  return {
    name: customer?.name ?? '',
    email: customer?.email ?? '',
    phone: customer?.phone ?? '',
    note: customer?.note ?? '',
    street: customer?.street ?? '',
    house_number: customer?.house_number ?? '',
    postal_code: customer?.postal_code ?? '',
    city: customer?.city ?? '',
  }
}

function hasAddressData(customer: Customer | null): boolean {
  if (customer == null) return false
  return [customer.street, customer.house_number, customer.postal_code, customer.city].some(
    v => v != null && String(v).trim() !== '',
  )
}

function trimOrNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length === 0 ? null : trimmed
}

export function CustomerDialog({ open, onOpenChange, customer, onSaved }: Props) {
  const { t } = useWording()
  const isEditing = customer != null
  const upsert = useUpsertCustomer()

  // Re-create the form key when the customer identity changes so default values reset cleanly.
  const formKey = customer?.id ?? '__new__'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid={IDS.root}>
        <DialogHeader>
          <DialogTitle>{isEditing ? t('orders.customer.edit') : t('orders.customer.new')}</DialogTitle>
        </DialogHeader>

        <CustomerForm
          key={formKey}
          customer={customer}
          submitting={upsert.isPending}
          serverError={upsert.error}
          onCancel={() => onOpenChange(false)}
          onSubmit={async values => {
            const payload = {
              id: customer?.id,
              name: values.name.trim(),
              email: trimOrNull(values.email),
              phone: trimOrNull(values.phone),
              note: trimOrNull(values.note),
              street: trimOrNull(values.street),
              house_number: trimOrNull(values.house_number),
              postal_code: trimOrNull(values.postal_code),
              city: trimOrNull(values.city),
            }
            const saved = await upsert.mutateAsync(payload)
            onSaved?.(saved as Customer)
            onOpenChange(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

type CustomerFormProps = {
  customer: Customer | null
  submitting: boolean
  serverError: Error | null
  onCancel: () => void
  onSubmit: (values: FormValues) => Promise<void>
}

function CustomerForm({ customer, submitting, serverError, onCancel, onSubmit }: CustomerFormProps) {
  const { t } = useWording()
  const defaultValues = useMemo(() => makeDefaults(customer), [customer])
  const [addressExpanded, setAddressExpanded] = useState(() => hasAddressData(customer))

  const form = useForm({
    defaultValues,
    validators: {
      // Mirrors the database's customers_contact_required check, so a save it would refuse is never sent.
      onChange: ({ value }) =>
        value.email.trim().length === 0 && value.phone.trim().length === 0
          ? t('orders.customer.contactRequired')
          : undefined,
    },
    onSubmit: async ({ value }) => {
      await onSubmit(value)
    },
  })

  return (
    <form
      onSubmit={e => {
        e.preventDefault()
        e.stopPropagation()
        void form.handleSubmit()
      }}
      className="flex flex-col gap-3"
    >
      {serverError && (
        <p data-testid={IDS.error} className="text-xs text-destructive">
          {describeFailure(serverError, t('orders.customer.failed'))}
        </p>
      )}

      <form.Field
        name="name"
        validators={{
          onChange: ({ value }) => (value.trim().length === 0 ? t('orders.customer.nameRequired') : undefined),
          onBlur: ({ value }) => (value.trim().length === 0 ? t('orders.customer.nameRequired') : undefined),
        }}
      >
        {field => (
          <FieldRow label={t('shared.field.name')} htmlFor={field.name} error={fieldError(field.state.meta)}>
            <Input
              id={field.name}
              name={field.name}
              data-testid={IDS.name}
              value={field.state.value}
              onChange={e => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              autoFocus
              required
              aria-invalid={fieldError(field.state.meta) ? true : undefined}
            />
          </FieldRow>
        )}
      </form.Field>

      <form.Field name="email">
        {field => (
          <FieldRow label={t('shared.field.email')} htmlFor={field.name}>
            <Input
              id={field.name}
              name={field.name}
              type="email"
              data-testid={IDS.email}
              value={field.state.value}
              onChange={e => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
            />
            {/* The flag belongs to the stored address: it is shown while that address is still in the field, and the database clears it when a changed one is saved. */}
            {customer?.email_bounced_at && field.state.value.trim() === (customer.email ?? '') && (
              <p data-testid={IDS.emailBounced} className="text-xs text-destructive">
                {t('orders.customer.emailBounced', { date: formatDateTimeDe(customer.email_bounced_at) })}
              </p>
            )}
          </FieldRow>
        )}
      </form.Field>

      <form.Field name="phone">
        {field => (
          <FieldRow label={t('shared.field.phone')} htmlFor={field.name}>
            <Input
              id={field.name}
              name={field.name}
              type="tel"
              data-testid={IDS.phone}
              value={field.state.value}
              onChange={e => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
            />
          </FieldRow>
        )}
      </form.Field>

      <form.Subscribe
        selector={state => (state.isTouched && typeof state.errorMap.onChange === 'string' ? state.errorMap.onChange : undefined)}
      >
        {contactError =>
          contactError && (
            <p data-testid={IDS.contactRequired} className="text-xs text-destructive">
              {contactError}
            </p>
          )
        }
      </form.Subscribe>

      <form.Field name="note">
        {field => (
          <FieldRow label={t('shared.field.note')} htmlFor={field.name}>
            <textarea
              id={field.name}
              name={field.name}
              data-testid={IDS.note}
              value={field.state.value}
              onChange={e => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              rows={2}
              className={cn(
                'w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
              )}
            />
          </FieldRow>
        )}
      </form.Field>

      <button
        type="button"
        onClick={() => setAddressExpanded(v => !v)}
        data-testid={IDS.addressToggle}
        className="flex items-center gap-1 self-start text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground"
        aria-expanded={addressExpanded}
      >
        {addressExpanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
        {t('shared.field.address')}
      </button>

      {addressExpanded && (
        <div className="grid grid-cols-[1fr_5rem] gap-3">
          <form.Field name="street">
            {field => (
              <FieldRow label={t('orders.customer.street')} htmlFor={field.name}>
                <Input
                  id={field.name}
                  name={field.name}
                  data-testid={IDS.street}
                  value={field.state.value}
                  onChange={e => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FieldRow>
            )}
          </form.Field>

          <form.Field name="house_number">
            {field => (
              <FieldRow label={t('orders.customer.houseNumber')} htmlFor={field.name}>
                <Input
                  id={field.name}
                  name={field.name}
                  data-testid={IDS.houseNumber}
                  value={field.state.value}
                  onChange={e => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FieldRow>
            )}
          </form.Field>

          <form.Field name="postal_code">
            {field => (
              <FieldRow label={t('orders.customer.postalCode')} htmlFor={field.name}>
                <Input
                  id={field.name}
                  name={field.name}
                  data-testid={IDS.postalCode}
                  value={field.state.value}
                  onChange={e => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FieldRow>
            )}
          </form.Field>

          <form.Field name="city">
            {field => (
              <FieldRow label={t('orders.customer.city')} htmlFor={field.name}>
                <Input
                  id={field.name}
                  name={field.name}
                  data-testid={IDS.city}
                  value={field.state.value}
                  onChange={e => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                />
              </FieldRow>
            )}
          </form.Field>
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" data-testid={IDS.cancel} onClick={onCancel} disabled={submitting}>
          {t('shared.action.cancel')}
        </Button>
        <form.Subscribe selector={state => state.canSubmit}>
          {canSubmit => (
            <Button type="submit" data-testid={IDS.submit} disabled={!canSubmit || submitting}>
              {submitting ? t('shared.action.saving') : t('shared.action.save')}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  )
}

function FieldRow({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

type FieldMeta = {
  errors: Array<string | { message?: string } | undefined | null>
  isTouched?: boolean
}

function fieldError(meta: FieldMeta): string | undefined {
  if (!meta.isTouched) return undefined
  for (const err of meta.errors) {
    if (typeof err === 'string') return err
    if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
      return err.message
    }
  }
  return undefined
}
