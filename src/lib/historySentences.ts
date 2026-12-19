import type { TFunction } from 'i18next'
import { approvalNoteText } from './approvalNote'
import type { Wording } from '../i18n'
import { glossaryLabel, type GlossaryGroup } from '../i18n/glossary'
import { en } from '../i18n/locales/en'
import { fillSlots } from '../i18n/slots'
import type { CustomerContactRow, OrderStatus, ProductStatus } from '../types/database'
import type { HistoryRow } from '../services/historyService'
import { PRODUCT_STATUS_META, ORDER_STATUS_META, orderStatusLabel, productStatusLabel, type StatusMeta } from './statusLabels'
import { productTypeLabel } from './productTypeLabels'
import { emailTemplateLabel } from './emailTemplateLabels'
import { fileRoleLabel } from './fileRoleLabels'
import { historyEventLabel } from './historyEventLabels'
import { formatDateShort } from './formatDate'
import { shortProductNumber } from './productShared'

/**
 * The wording of a history entry: one human sentence per event, shared by the
 * order's History tab and the global History page so an entry reads the same
 * on both. The sentences are texts of the catalog (`history.sentence`), so each
 * language puts the names and values where its sentence needs them. Pure —
 * `HistoryEntryLine` renders the segments.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isKeyOf<Words extends object>(words: Words, key: string | null): key is keyof Words & string {
  return key !== null && Object.hasOwn(words, key)
}

/**
 * What a PRODUCT_* event's product was, from the meta snapshot: "12× Banner".
 * The sentence names the product by its number; this says what it is, which is
 * the only record left once the row itself is deleted.
 */
function productKind(t: TFunction, meta: Record<string, unknown> | null): string {
  // The database's entries keep the product's full content under `after`
  // (created, updated) or `before` (cancelled); entries written before that
  // keep type and quantity at the top.
  const content = isRecord(meta?.after) ? meta.after : isRecord(meta?.before) ? meta.before : meta
  const type = typeof content?.type === 'string' ? content.type : null
  const kind = type ? productTypeLabel(t, type) : t('history.word.productKind')
  const quantity = typeof content?.quantity === 'number' ? `${content.quantity}× ` : ''
  return `${quantity}${kind}`
}

/** {field} of a SETTINGS_CHANGED sentence: the setting by the column in meta.field. */
function settingFieldWord(t: TFunction, field: string | null): string {
  return isKeyOf(en.history.settingField, field) ? t(`history.settingField.${field}`) : t('history.word.settings')
}

/** SETTINGS_CHANGED meta.field → the glossary list its values are words of. */
const SETTING_FIELD_VALUES: Record<string, GlossaryGroup> = {
  delivery: 'delivery',
  priority: 'priority',
  payment_method: 'paymentMethod',
}

/** SETTINGS_CHANGED meta value → display text (dates formatted, enums labelled). */
function settingValueText(field: string, value: unknown, wording: Wording): string | null {
  if (value == null || value === '') return null
  const raw = String(value)
  if (field === 'deadline') {
    const text = formatDateShort(raw, wording.language)
    return text === '—' ? raw : text
  }
  const values = SETTING_FIELD_VALUES[field]
  return values ? glossaryLabel(wording.t, values, raw) : raw
}

/** The customer's columns a change is worded with: one that is added without a word does not compile. */
const CUSTOMER_FIELD_WORDS: Record<
  Exclude<keyof CustomerContactRow, 'id' | 'created_at' | 'email_bounced_at' | 'is_archived'>,
  string
> = en.history.customerField

/** {field} of a CUSTOMER_UPDATED sentence: the column in meta.field, as stored when this version does not know it. */
function customerFieldWord(t: TFunction, field: string | null): string {
  if (isKeyOf(CUSTOMER_FIELD_WORDS, field)) return t(`history.customerField.${field}`)
  return field ?? t('history.word.customerData')
}

/** A file's name from the entry: kept on the entry itself, or in the file row it was created with (meta.after). */
export function historyFileName(t: TFunction, meta: Record<string, unknown> | null): string {
  if (typeof meta?.display_name === 'string') return meta.display_name
  const after = meta?.after
  if (isRecord(after) && typeof after.display_name === 'string') return after.display_name
  return t('history.word.file')
}

function fileRoleText(t: TFunction, value: unknown): string {
  return typeof value === 'string' ? fileRoleLabel(t, value) : t('history.word.noRole')
}

/** A stamp model's name with its ink colour: pads of one name differ only by colour. */
export function stampModelLabel(t: TFunction, model: { name: string; color: string | null }): string {
  const color = model.color ? glossaryLabel(t, 'stampColor', model.color) : null
  return [model.name, color].filter(Boolean).join(' · ')
}

/** The stock item a stock entry concerns: "Model · Ink colour" for a stamp model, "Model · Colour · Size" for a textile variant. */
export function stockItemLabel(t: TFunction, entry: HistoryRow): string {
  if (entry.stamp_models) return stampModelLabel(t, entry.stamp_models)
  const variant = entry.textile_variants
  if (variant) return [variant.textile_models?.name, variant.color, variant.size].filter(Boolean).join(' · ')
  return t('history.word.stockItem')
}

export function historyMeta(entry: HistoryRow): Record<string, unknown> | null {
  return isRecord(entry.meta) ? entry.meta : null
}

/** Name from a meta snapshot (written at event time), falling back to the current users map. */
function metaName(
  meta: Record<string, unknown> | null,
  nameKey: string,
  idKey: string,
  staffById: Map<string, string>,
): string | null {
  if (!meta) return null
  const name = meta[nameKey]
  if (typeof name === 'string' && name) return name
  const id = meta[idKey]
  if (typeof id === 'string' && id) return staffById.get(id) ?? '—'
  return null
}

/**
 * A sentence is a list of segments so each part can carry its own styling:
 * plain strings render as-is, persons/products/quotes get a colour highlight,
 * statuses render in the status' actual colour. A product carries its id while
 * it still exists, which makes it a link to the product.
 */
export type Segment =
  | string
  | { kind: 'person'; text: string }
  | { kind: 'product'; text: string; productId: string | null }
  | { kind: 'duration'; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'status'; text: string; meta: StatusMeta }

export function segmentText(t: TFunction, segment: Segment): string {
  if (typeof segment === 'string') return segment
  return segment.kind === 'quote' ? t('shared.log.quote', { text: segment.text }) : segment.text
}

type Sentences = typeof en.history.sentence
type Additions = typeof en.history.addition

/** The names of a text's placeholders. */
type SlotOf<Text> = Text extends `${string}{${infer Name}}${infer Rest}` ? Name | SlotOf<Rest> : never

function fillText(t: TFunction, key: string, parts: Record<string, Segment | Segment[]>): Segment[] {
  // The key is put together, so its type cannot name it; the two functions below only pass keys of the catalog.
  return fillSlots(slots => (t as (key: string, values: Record<string, string>) => string)(key, slots), parts).flat()
}

/** A sentence of the catalog with a segment in each of its placeholders. */
function sentence<Key extends keyof Sentences>(
  t: TFunction,
  key: Key,
  parts: Record<SlotOf<Sentences[Key]>, Segment>,
): Segment[] {
  return fillText(t, `history.sentence.${key}`, parts)
}

/** A sentence with what follows it: the note, the stock counts. */
function withAddition<Key extends keyof Additions>(
  t: TFunction,
  key: Key,
  parts: Record<Exclude<SlotOf<Additions[Key]>, 'sentence'>, Segment> & { sentence: Segment[] },
): Segment[] {
  return fillText(t, `history.addition.${key}`, parts)
}

/** Text the entry holds under this key; null when there is none. */
function metaText(meta: Record<string, unknown> | null, key: string): string | null {
  const value = meta?.[key]
  return typeof value === 'string' && value ? value : null
}

function metaNumber(meta: Record<string, unknown> | null, key: string): number | null {
  const value = meta?.[key]
  return typeof value === 'number' ? value : null
}

/**
 * One human sentence per event: "Brian moved LFP-01 to <Prepress>",
 * "Brian logged 45 min for Anna on TEX-02". The date is prefixed by the
 * renderer so it can be styled separately. An order-level entry speaks of
 * "the order": the order's tab is that order, and the History page names it
 * beside the sentence.
 */
export function historySegments(
  entry: HistoryRow,
  productLabel: string | null,
  productId: string | null,
  staffById: Map<string, string>,
  wording: Wording,
): Segment[] {
  const { t } = wording
  const user: Segment = {
    kind: 'person',
    text: entry.user_id ? (staffById.get(entry.user_id) ?? t('history.word.someone')) : t('history.word.system'),
  }
  const product: Segment = productLabel
    ? { kind: 'product', text: productLabel, productId }
    : t('history.word.product')
  const meta = historyMeta(entry)
  const orderStatus = (status: OrderStatus): Segment => ({
    kind: 'status',
    text: orderStatusLabel(t, status),
    meta: ORDER_STATUS_META[status],
  })
  const productStatus = (status: ProductStatus): Segment => ({
    kind: 'status',
    text: productStatusLabel(t, status),
    meta: PRODUCT_STATUS_META[status],
  })
  const quote = (text: string): Segment => ({ kind: 'quote', text })
  const person = (text: string): Segment => ({ kind: 'person', text })
  /** The sentence, followed by the note the entry holds, if it holds one. */
  const withNote = (said: Segment[]): Segment[] => {
    const note = metaText(meta, 'note')
    return note ? withAddition(t, 'note', { sentence: said, note: quote(approvalNoteText(t, note)) }) : said
  }

  switch (entry.event_type) {
    case 'ORDER_CREATED':
      return sentence(t, 'orderCreated', { user })
    case 'PROCESSING_STARTED':
      return sentence(t, 'processingStarted', { user, status: orderStatus('IN_PROGRESS') })
    case 'PREPRESS_READY':
      // Only ever automatic: the database moves a ready product, in the write
      // of whoever's change made it ready.
      return sentence(t, 'movedToPrepress', { product, status: productStatus('PREPRESS') })
    case 'RETURNED_TO_PREPRESS':
      return sentence(t, 'returnedToPrepress', { user, product, status: productStatus('PREPRESS') })
    case 'PRODUCTION_READY_SET': {
      const status = productStatus('IN_PRODUCTION')
      // Written by the database when a customer approval lands — nobody clicked.
      if (meta?.automatic === true) return sentence(t, 'releasedOnApproval', { product, status })
      return sentence(t, 'released', { user, product, status })
    }
    case 'MARKED_DONE':
      return sentence(t, 'markedDone', { user, product, status: productStatus('DONE') })
    case 'ORDER_FINISHED':
      // The order's button or the last open product being done — either way the user's change.
      return sentence(t, 'orderFinished', { user, status: orderStatus('FINISHED') })
    case 'ORDER_REOPENED':
      return sentence(t, 'orderReopened', { user })
    case 'ORDER_BILLED':
      return sentence(t, 'orderBilled', { user, status: orderStatus('BILLED') })
    case 'ORDER_CLOSED_CASH':
      return sentence(t, 'orderClosedCash', { user, status: orderStatus('BILLED') })
    case 'EMERGENCY_TRIGGERED':
      return sentence(t, 'forceReleased', { user, product, status: productStatus('IN_PRODUCTION') })
    case 'STOCK_AUTO_DEDUCTED': {
      // Written by the release (or the approval) it shares its action with,
      // one entry per stock item.
      const quantity = metaNumber(meta, 'quantity')
      const item = stockItemLabel(t, entry)
      if (quantity === null) return sentence(t, 'stockDeductedNoQuantity', { item, product })
      return sentence(t, 'stockDeducted', { quantity: String(quantity), item, product })
    }
    case 'STOCK_BOOKED': {
      // A booking by hand on a stock page; the item is named beside the sentence.
      const inbound = meta?.direction === 'INBOUND'
      const quantity = metaNumber(meta, 'quantity')
      const before = metaNumber(meta, 'stock_before')
      const after = metaNumber(meta, 'stock_after')
      const booked =
        quantity === null
          ? sentence(t, inbound ? 'stockBookedInNoQuantity' : 'stockBookedOutNoQuantity', { user })
          : sentence(t, inbound ? 'stockBookedIn' : 'stockBookedOut', { user, quantity: String(quantity) })
      const counted =
        before === null || after === null
          ? booked
          : withAddition(t, 'stockCounts', { sentence: booked, before: String(before), after: String(after) })
      return withNote(counted)
    }
    case 'CUSTOMER_CREATED':
      return sentence(t, 'customerCreated', { user })
    case 'CUSTOMER_UPDATED': {
      // One entry per changed field; the customer is named beside the sentence.
      const fieldName = metaText(meta, 'field')
      if (fieldName === 'is_archived') {
        return sentence(t, meta?.next === true ? 'customerArchived' : 'customerRestored', { user })
      }
      const field = customerFieldWord(t, fieldName)
      const previous = metaText(meta, 'previous')
      const next = metaText(meta, 'next')
      if (next && previous) {
        return sentence(t, 'customerFieldChanged', { user, field, previous: quote(previous), next: quote(next) })
      }
      if (next) return sentence(t, 'customerFieldSet', { user, field, next: quote(next) })
      if (previous) return sentence(t, 'customerFieldEmptied', { user, field, previous: quote(previous) })
      return sentence(t, 'customerFieldCleared', { user, field })
    }
    case 'CUSTOMER_APPROVAL_ACTIVATED':
      return sentence(t, 'approvalActivated', { user, product })
    case 'CUSTOMER_APPROVAL_DEACTIVATED':
      return sentence(t, 'approvalDeactivated', { user, product })
    case 'CUSTOMER_APPROVAL_REQUESTED': {
      const round = metaNumber(meta, 'round')
      const requested =
        round === null
          ? sentence(t, 'approvalRequestedNoRound', { user, product })
          : sentence(t, 'approvalRequested', { user, product, round: String(round) })
      return meta?.mailed === false ? withAddition(t, 'notMailed', { sentence: requested }) : requested
    }
    case 'CUSTOMER_APPROVAL_GRANTED':
      // `by` is CUSTOMER when the answer came through the page; an employee
      // recording it by hand is the entry's user.
      if (meta?.by === 'CUSTOMER') return sentence(t, 'approvedByCustomer', { product })
      return sentence(t, 'approvalRecorded', { user, product })
    case 'CUSTOMER_APPROVAL_CHANGES_REQUESTED':
      if (meta?.by === 'CUSTOMER') return withNote(sentence(t, 'changesRequestedByCustomer', { product }))
      return withNote(sentence(t, 'changesRecorded', { user, product }))
    case 'CUSTOMER_APPROVAL_WITHDRAWN':
      return sentence(t, 'approvalWithdrawn', { user, product })
    case 'CUSTOMER_APPROVAL_EXPIRED':
      return sentence(t, 'approvalExpired', { product })
    case 'CUSTOMER_APPROVAL_BYPASSED':
      return sentence(t, 'approvalBypassed', { user, product })
    case 'ROLLED_BACK':
      return sentence(t, 'movedBackToSetup', { product, status: productStatus('IN_SETUP') })
    case 'CANCELLED':
      return sentence(t, 'orderCancelled', { user })
    case 'ORDER_ARCHIVED':
      return sentence(t, 'orderArchived', { user })
    case 'ORDER_BILLING_NOTE_CHANGED': {
      const next = metaText(meta, 'next')
      return next ? sentence(t, 'billingNoteSet', { user, next: quote(next) }) : sentence(t, 'billingNoteCleared', { user })
    }
    case 'PRODUCT_CANCELLED':
      return sentence(t, 'productCancelled', { user, product })
    case 'SETTINGS_CHANGED': {
      const fieldName = metaText(meta, 'field')
      const field = settingFieldWord(t, fieldName)
      const next = fieldName ? settingValueText(fieldName, meta?.next, wording) : null
      if (productLabel) {
        // Product override: next null = the override was cleared back to the order's value.
        if (!next) return sentence(t, 'productSettingReset', { user, field, product })
        return sentence(t, 'productSettingSet', { user, field, product, next })
      }
      if (!next) return sentence(t, 'orderSettingCleared', { user, field })
      const previous = fieldName ? settingValueText(fieldName, meta?.previous, wording) : null
      if (!previous) return sentence(t, 'orderSettingSet', { user, field, next })
      return sentence(t, 'orderSettingChanged', { user, field, previous, next })
    }
    case 'PRODUCT_CREATED':
      return sentence(t, 'productAdded', { user, product, kind: productKind(t, meta) })
    case 'PRODUCT_UPDATED':
      return sentence(t, 'productUpdated', { user, product, kind: productKind(t, meta) })
    case 'PRODUCT_DELETED': {
      // The product row is gone (product_id is null); its number was
      // snapshotted into meta, so the sentence names it from there.
      const number = metaText(meta, 'product_number')
      const deleted: Segment = number
        ? { kind: 'product', text: shortProductNumber(number), productId: null }
        : t('history.word.product')
      return sentence(t, 'productDeleted', { user, product: deleted, kind: productKind(t, meta) })
    }
    case 'FILE_ADDED': {
      const file = historyFileName(t, meta)
      // With a product: the order's file attached to that product.
      return productLabel ? sentence(t, 'fileAttached', { user, file, product }) : sentence(t, 'fileAdded', { user, file })
    }
    case 'FILE_REMOVED':
      return sentence(t, 'fileRemoved', { user, file: historyFileName(t, meta) })
    case 'FILE_RENAMED':
      return sentence(t, 'fileRenamed', {
        user,
        previous: metaText(meta, 'previous') ?? t('history.word.file'),
        next: metaText(meta, 'next') ?? '—',
      })
    case 'FILE_ROLE_CHANGED':
      return sentence(t, 'fileRoleChanged', {
        user,
        file: historyFileName(t, meta),
        previous: fileRoleText(t, meta?.previous),
        next: fileRoleText(t, meta?.next),
      })
    case 'ASSIGNEE_CHANGED': {
      // By hand or the stage's default — the database writes both the same
      // way; a handover shares its action with the step that caused it.
      // Entries written before the database recorded them use the older keys.
      const previous =
        metaName(meta, 'previous_name', 'previous', staffById) ??
        metaName(meta, 'previous_assignee_name', 'previous_assignee_id', staffById)
      const next =
        metaName(meta, 'next_name', 'next', staffById) ?? metaName(meta, 'new_assignee_name', 'new_assignee_id', staffById)
      if (next && previous) {
        return sentence(t, 'reassigned', { user, product, previous: person(previous), next: person(next) })
      }
      if (next) return sentence(t, 'assigned', { user, product, next: person(next) })
      if (previous) return sentence(t, 'unassigned', { user, product, previous: person(previous) })
      return sentence(t, 'assigneeChanged', { user, product })
    }
    case 'TIME_LOGGED':
    case 'TIME_LOG_DELETED': {
      const logged = entry.event_type === 'TIME_LOGGED'
      const minutes = metaNumber(meta, 'minutes')
      if (minutes === null) return sentence(t, logged ? 'timeLoggedNoMinutes' : 'timeLogDeletedNoMinutes', { user, product })
      const duration: Segment = { kind: 'duration', text: t('shared.duration.minutes', { minutes }) }
      const attributed = metaName(meta, 'user_name', 'user_id', staffById)
      if (attributed && meta?.user_id !== entry.user_id) {
        return sentence(t, logged ? 'timeLoggedFor' : 'timeLogDeletedFor', {
          user,
          duration,
          person: person(attributed),
          product,
        })
      }
      return sentence(t, logged ? 'timeLogged' : 'timeLogDeleted', { user, duration, product })
    }
    case 'EMAIL_SENT':
    case 'EMAIL_FAILED':
    case 'EMAIL_BOUNCED':
      return emailSegments(t, entry.event_type, meta, productLabel ? product : null)
    default:
      return sentence(t, 'other', { user, event: historyEventLabel(t, entry.event_type) })
  }
}

/**
 * The sentence of a mail's entry. Written by the sender or the webhook, never
 * by a person; the details are the meta snapshot. `product` is null for a mail
 * about the whole order.
 */
function emailSegments(
  t: TFunction,
  event: 'EMAIL_SENT' | 'EMAIL_FAILED' | 'EMAIL_BOUNCED',
  meta: Record<string, unknown> | null,
  product: Segment | null,
): Segment[] {
  const templateName = metaText(meta, 'template')
  const template = templateName ? emailTemplateLabel(t, templateName) : t('history.word.email')
  const recipient = metaText(meta, 'recipient')

  switch (event) {
    case 'EMAIL_SENT': {
      const subject: Segment = { kind: 'quote', text: metaText(meta, 'subject') ?? '—' }
      const mail = { template, subject, recipient: recipient ?? '—' }
      return product ? sentence(t, 'emailSentAbout', { ...mail, product }) : sentence(t, 'emailSent', mail)
    }
    case 'EMAIL_FAILED': {
      const failed = emailFailedSegments(t, template, recipient, product)
      return meta?.reason === 'unknown_template' ? withAddition(t, 'unknownTemplate', { sentence: failed }) : failed
    }
    case 'EMAIL_BOUNCED': {
      const mail = { template, recipient: recipient ?? '—' }
      const bounced = product ? sentence(t, 'emailBouncedAbout', { ...mail, product }) : sentence(t, 'emailBounced', mail)
      const reason = metaText(meta, 'reason')
      return reason ? withAddition(t, 'note', { sentence: bounced, note: reason }) : bounced
    }
  }
}

/** A mail given up on before its recipient was looked up has none. */
function emailFailedSegments(
  t: TFunction,
  template: string,
  recipient: string | null,
  product: Segment | null,
): Segment[] {
  if (recipient && product) return sentence(t, 'emailFailedAbout', { template, recipient, product })
  if (recipient) return sentence(t, 'emailFailed', { template, recipient })
  if (product) return sentence(t, 'emailFailedNoRecipientAbout', { template, product })
  return sentence(t, 'emailFailedNoRecipient', { template })
}
