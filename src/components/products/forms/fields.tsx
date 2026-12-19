/**
 * Shared form-field components on TanStack Form + Shadcn primitives.
 *
 * Each widget binds a Shadcn input to a TanStack `field` (for value state) and
 * shows an explicit `error`. The error map comes from the form calling
 * `validateProduct(...)` directly — the widgets do no validation themselves.
 * An error is the key of its message; `FieldError` is where it becomes text.
 */

import { type AnyFieldApi } from '@tanstack/react-form'
import { useContext, useState, type ComponentProps, type ReactNode } from 'react'
import { Send } from 'lucide-react'
import { ProductViewContext, RequestApprovalContext, SubmitAttemptedContext, useSubmitAttempted } from './formContexts'
import { Input } from '../../ui/input'
import { Textarea } from '../../ui/textarea'
import { Label } from '../../ui/label'
import { Badge } from '../../ui/badge'
import { Button } from '../../ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select'
import type { FileRow } from '../../../services/fileService'
import { FilePicker } from '../../FilePicker'
import { useRevealFile } from '../../../hooks/useRevealFile'
import { useWording } from '../../../i18n/useWording'
import type { FieldErrorKey } from '../../../lib/products/schemas/_shared'
import { optionLabel, type SpecOption } from '../../../lib/products/specOptions'
import { cn } from '@/lib/utils'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.orders.productDetail.basicInfo
const FILE_IDS = IDS.files

/** Marks an input for the e2e suite: one shared test ID, the field name as the instance key. */
const fieldTestAttrs = (field: AnyFieldApi) => ({ 'data-testid': IDS.field, 'data-field': field.name })

/** The error line under a field, in the language the app is shown in. Nothing while there is no error. */
export function FieldError({ error }: { error?: FieldErrorKey }) {
  const { t } = useWording()
  if (!error) return null
  return <p className="text-xs text-destructive">{t(error)}</p>
}

export function FieldRow({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string
  htmlFor?: string
  error?: FieldErrorKey
  hint?: string
  /** `col-span-full` for a field that takes a whole row of the form grid. */
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      <FieldError error={error} />
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const asString = (v: unknown): string => (v == null ? '' : String(v))

/** The form's text input: as tall as the select beside it in the grid. */
function FieldInput({ className, ...props }: ComponentProps<typeof Input>) {
  return <Input className={cn('h-8 text-sm', className)} {...props} />
}

/**
 * The `<form>` every per-type form is wrapped in. It owns the submit-attempt
 * flag, so a freshly-opened form stays quiet and pressing Save is what asks it
 * to point at what is missing.
 *
 * The fields lay out as a grid: as many columns as fit the pane, each at
 * least a short select wide. A field that needs the whole row (free text,
 * files, the actions) spans it with `col-span-full`.
 */
export function FormShell({ children, onSubmit, className = 'grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] items-start gap-x-4 gap-y-3' }: { children: ReactNode; onSubmit: () => void; className?: string }) {
  const [attempted, setAttempted] = useState(false)
  return (
    <SubmitAttemptedContext.Provider value={attempted}>
      <form
        onSubmit={event => {
          event.preventDefault()
          event.stopPropagation()
          setAttempted(true)
          onSubmit()
        }}
        className={className}
      >
        {children}
      </form>
    </SubmitAttemptedContext.Provider>
  )
}

/**
 * An error is surfaced once the user has blurred out of the field, or as soon as
 * Save has been pressed, so a freshly-opened (empty) form doesn't render every
 * required-field error up front. The raw error map still blocks the save, so
 * nothing invalid is written regardless.
 */
function useShownError(field: AnyFieldApi, error?: FieldErrorKey): FieldErrorKey | undefined {
  const attempted = useSubmitAttempted()
  return field.state.meta.isBlurred || attempted ? error : undefined
}

/** Single-line text (or numeric-as-text, to allow comma decimals). */
export function TextField({ field, label, error, hint, autoFocus }: { field: AnyFieldApi; label: string; error?: FieldErrorKey; hint?: string; autoFocus?: boolean }) {
  const shown = useShownError(field, error)
  return (
    <FieldRow label={label} htmlFor={field.name} error={shown} hint={hint}>
      <FieldInput
        id={field.name}
        name={field.name}
        {...fieldTestAttrs(field)}
        value={asString(field.state.value)}
        onChange={e => field.handleChange(e.target.value)}
        onBlur={field.handleBlur}
        autoFocus={autoFocus}
        aria-invalid={shown ? true : undefined}
      />
    </FieldRow>
  )
}

export function TextareaField({ field, label, error, rows = 6, hint }: { field: AnyFieldApi; label: string; error?: FieldErrorKey; rows?: number; hint?: string }) {
  const shown = useShownError(field, error)
  return (
    <FieldRow label={label} htmlFor={field.name} error={shown} hint={hint} className="col-span-full">
      <Textarea
        id={field.name}
        name={field.name}
        {...fieldTestAttrs(field)}
        rows={rows}
        value={asString(field.state.value)}
        onChange={e => field.handleChange(e.target.value || null)}
        onBlur={field.handleBlur}
        aria-invalid={shown ? true : undefined}
      />
    </FieldRow>
  )
}

/** Optional integer input (e.g. quantity). Stores the raw string; the schema coerces. */
export function QuantityField({ field, label, error, hint }: { field: AnyFieldApi; label?: string; error?: FieldErrorKey; hint?: string }) {
  const { t } = useWording()
  const shown = useShownError(field, error)
  return (
    <FieldRow label={label ?? t('glossary.term.quantity')} htmlFor={field.name} error={shown} hint={hint}>
      <FieldInput
        id={field.name}
        name={field.name}
        {...fieldTestAttrs(field)}
        type="number"
        min={1}
        value={asString(field.state.value)}
        onChange={e => field.handleChange(e.target.value === '' ? null : e.target.value)}
        onBlur={field.handleBlur}
        placeholder="—"
        aria-invalid={shown ? true : undefined}
      />
    </FieldRow>
  )
}

export function DateField({ field, label, error }: { field: AnyFieldApi; label: string; error?: FieldErrorKey }) {
  const shown = useShownError(field, error)
  return (
    <FieldRow label={label} htmlFor={field.name} error={shown}>
      <FieldInput
        id={field.name}
        name={field.name}
        {...fieldTestAttrs(field)}
        type="date"
        value={asString(field.state.value)}
        onChange={e => field.handleChange(e.target.value || null)}
        onBlur={field.handleBlur}
        aria-invalid={shown ? true : undefined}
      />
    </FieldRow>
  )
}

/** Shadcn Select bound to a string field. */
export function SelectField({ field, label, options, error, placeholder = '—' }: { field: AnyFieldApi; label: string; options: SpecOption[]; error?: FieldErrorKey; placeholder?: string }) {
  const { t } = useWording()
  const current = asString(field.state.value)
  const shown = useShownError(field, error)
  return (
    <FieldRow label={label} htmlFor={field.name} error={shown}>
      <Select value={current || undefined} onValueChange={v => field.handleChange(v)}>
        <SelectTrigger className="w-full" aria-invalid={shown ? true : undefined} onBlur={field.handleBlur}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map(o => (
            <SelectItem key={o.value} value={o.value}>
              {optionLabel(t, o)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldRow>
  )
}

/** Tri-state boolean (— / Yes / No) — preserves the explicit-unset semantics. */
export function BooleanField({ field, label, error }: { field: AnyFieldApi; label: string; error?: FieldErrorKey }) {
  const { t } = useWording()
  const v = field.state.value
  const current = v === true ? 'true' : v === false ? 'false' : undefined
  const shown = useShownError(field, error)
  return (
    <FieldRow label={label} htmlFor={field.name} error={shown}>
      <Select value={current} onValueChange={s => field.handleChange(s === 'true')}>
        <SelectTrigger className="w-full" aria-invalid={shown ? true : undefined} onBlur={field.handleBlur}>
          <SelectValue placeholder="—" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="true">{t('shared.answer.yes')}</SelectItem>
          <SelectItem value="false">{t('shared.answer.no')}</SelectItem>
        </SelectContent>
      </Select>
    </FieldRow>
  )
}

/** Width × height pair. The OR-required message comes from the validator's
 *  synthetic `format` key, passed in as `formatError`. */
export function DimensionFields({
  widthField,
  heightField,
  formatError,
  unit = 'mm',
}: {
  widthField: AnyFieldApi
  heightField: AnyFieldApi
  formatError?: FieldErrorKey
  unit?: string
}) {
  const { t } = useWording()
  // The dimension error is a synthetic OR-required message spanning both inputs;
  // reveal it once either has been blurred, or once Save has been pressed.
  const attempted = useSubmitAttempted()
  const shown = attempted || widthField.state.meta.isBlurred || heightField.state.meta.isBlurred ? formatError : undefined
  return (
    <FieldRow label={t('productForms.field.dimensions', { unit })} error={shown}>
      <div className="flex items-center gap-2">
        <FieldInput
          aria-label={t('productForms.field.width')}
          placeholder={t('productForms.field.width')}
          value={asString(widthField.state.value)}
          onChange={e => widthField.handleChange(e.target.value === '' ? null : e.target.value)}
          onBlur={widthField.handleBlur}
        />
        <span className="text-muted-foreground">×</span>
        <FieldInput
          aria-label={t('productForms.field.height')}
          placeholder={t('productForms.field.height')}
          value={asString(heightField.state.value)}
          onChange={e => heightField.handleChange(e.target.value === '' ? null : e.target.value)}
          onBlur={heightField.handleBlur}
        />
      </div>
    </FieldRow>
  )
}

/**
 * Per-product file assignment: a chip per attached file over the shared
 * `FilePicker`. Artwork can be dropped straight onto the picker, so a product
 * no longer has to wait for the order's Files tab to hold the file first —
 * dropping links it to the order and attaches it to the product in one go.
 * In view mode only the chips remain (a dash while there are none).
 */
export function FilePickerField({ orderId, value, onChange, orderFiles }: { orderId: string; value: string[]; onChange: (next: string[]) => void; orderFiles: FileRow[] }) {
  const { t } = useWording()
  const viewing = useContext(ProductViewContext)
  const attached = new Set(value)
  const revealFile = useRevealFile()
  return (
    <FieldRow label={t('files.title')} className="col-span-full">
      <div data-testid={FILE_IDS.root} className="flex flex-col gap-2">
        {(value.length > 0 || viewing) && (
          <div className="flex flex-wrap items-center gap-2">
            {viewing && value.length > 0 && <RequestApprovalShortcut />}
            {viewing && value.length === 0 && <span className="text-sm text-muted-foreground">—</span>}
            {value.map(fid => {
              const file = orderFiles.find(f => f.id === fid)
              return (
              <Badge key={fid} data-testid={FILE_IDS.chip} data-file-id={fid} variant="secondary" className="gap-1">
                {file ? (
                  <button
                    type="button"
                    title={`${t('files.table.open')}\n${file.path}`}
                    onClick={() => void revealFile(file.path)}
                    className="max-w-45 cursor-pointer truncate rounded-sm hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {file.display_name}
                  </button>
                ) : (
                  <span className="max-w-45 truncate">{fid}</span>
                )}
                {!viewing && (
                  <button type="button" data-testid={FILE_IDS.chipRemove} className="cursor-pointer" title={t('shared.action.remove')} onClick={() => onChange(value.filter(id => id !== fid))}>
                    ×
                  </button>
                )}
              </Badge>
              )
            })}
          </div>
        )}
        {!viewing && (
          <FilePicker
            orderId={orderId}
            orderFiles={orderFiles}
            hasPicks={value.length > 0}
            collapsedLabel={t('productForms.attachedFiles.attachAnother')}
            // A product holds a file once, so an attached one is listed as taken.
            isFilePicked={file => attached.has(file.id)}
            fileBadge={file => (attached.has(file.id) ? <Badge variant="outline">{t('productForms.attachedFiles.attached')}</Badge> : null)}
            onPick={fileIds => onChange([...value, ...fileIds.filter(fid => !attached.has(fid))])}
          />
        )}
      </div>
    </FieldRow>
  )
}

/**
 * *Request approval* beside the product's files on the read-only *Basic info*
 * tab: switches to the Files tab, where the proofs are picked and the request
 * is sent. Renders nothing where no switch is provided (`RequestApprovalContext`).
 */
export function RequestApprovalShortcut() {
  const { t } = useWording()
  const requestApproval = useContext(RequestApprovalContext)
  if (!requestApproval) return null
  return (
    <Button type="button" size="xs" variant="outline" data-testid={IDS.requestApproval} onClick={requestApproval}>
      <Send /> {t('files.approval.request')}
    </Button>
  )
}

/**
 * Cancel + Save. Save stays pressable while the form is incomplete: pressing it
 * is how the user asks which fields are missing (`FormShell` then reveals them).
 */
export function FormActions({ submitting, editing, onCancel }: { submitting: boolean; editing: boolean; onCancel: () => void }) {
  const { t } = useWording()
  const viewing = useContext(ProductViewContext)
  if (viewing) return null
  return (
    <div className="col-span-full flex gap-2 pt-1">
      <Button type="submit" data-testid={IDS.submit} disabled={submitting}>
        {submitting ? t('shared.action.saving') : editing ? t('shared.action.save') : t('products.new.add')}
      </Button>
      <Button type="button" variant="outline" data-testid={IDS.cancel} onClick={onCancel} disabled={submitting}>
        {t('shared.action.cancel')}
      </Button>
    </div>
  )
}
