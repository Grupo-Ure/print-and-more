import { addDays, format, parseISO } from 'date-fns'
import { Constants, type Database } from '../../src/types/supabase'

type HistoryEvent = Database['public']['Enums']['history_event']

// ── The period ────────────────────────────────────────────────────────────

/** The shop's time zone, in which the export reads an entry's day. */
const SHOP_TIME_ZONE = 'Europe/Berlin'

/** A period of whole days, both inclusive, as `export_business_audit` takes it. */
export type AuditExportPeriod = { from: string; to: string }

/** Today's date in the shop's time zone. Produced at call time. */
function todayInShop(): string {
  // The en-CA locale writes a date as yyyy-MM-dd.
  return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TIME_ZONE }).format(new Date())
}

/** The period of today alone: every entry a test writes falls inside it. */
export function todaysPeriod(): AuditExportPeriod {
  const today = todayInShop()
  return { from: today, to: today }
}

/**
 * A moment on the day before today's period: mid-morning UTC, which is the
 * same date in the shop's time zone in summer and winter alike.
 */
export function dayBeforeThePeriod(): string {
  const yesterday = format(addDays(parseISO(todayInShop()), -1), 'yyyy-MM-dd')
  return `${yesterday}T10:00:00Z`
}

// ── The groups ────────────────────────────────────────────────────────────

/** The nine groups of the transaction list, in the order the export states them. */
export const ALL_GROUPS = [
  'order_lifecycle',
  'order_terms',
  'products',
  'customer_approval',
  'worked_time',
  'files',
  'customers',
  'correspondence',
  'stock',
] as const

/** One of the nine groups. */
export type AuditExportGroup = (typeof ALL_GROUPS)[number]

/** The group of the stock bookings and deductions. */
export const STOCK_GROUP: AuditExportGroup = 'stock'

/** Every group but the stock group. */
export const GROUPS_WITHOUT_STOCK: AuditExportGroup[] = ALL_GROUPS.filter(group => group !== STOCK_GROUP)

// ── Transaction names ─────────────────────────────────────────────────────

/** An order's deadline change, stored as a SETTINGS_CHANGED entry naming the field. */
export const ORDER_DEADLINE_CHANGED_TRANSACTION = 'ORDER_DEADLINE_CHANGED'

/** A product's settings change, stored as a SETTINGS_CHANGED entry on the product. */
export const PRODUCT_SETTINGS_CHANGED_TRANSACTION = 'PRODUCT_SETTINGS_CHANGED'

/** An order's cancellation, stored as a CANCELLED entry. */
export const ORDER_CANCELLED_TRANSACTION = 'ORDER_CANCELLED'

/** Every value `history_event` has, as the generated types list them. */
export const ALL_HISTORY_EVENTS: readonly HistoryEvent[] = Constants.public.Enums.history_event

/** Postgres' error code for a caller the function refuses for their role. */
export const INSUFFICIENT_PRIVILEGE = '42501'

// ── The document, and what a spec reads out of it ─────────────────────────

/** A row of the document: the record's columns as the database has them. */
type DocumentRow = Record<string, unknown> & { id: string }

/** One exported entry: the history row with its transaction name and group. */
type DocumentEntry = DocumentRow & { order_id: string | null; transaction_name: string }

/** One exported product, with its specification as `fn_product_snapshot` serialises it. */
type DocumentProduct = DocumentRow & { specification: { spec?: Record<string, unknown> } }

/** As much of the document `export_business_audit` returns as the specs read. */
export type AuditExportDocument = {
  statement: { groups_left_out: AuditExportGroup[] }
  entries: DocumentEntry[]
  orders: DocumentRow[]
  products: DocumentProduct[]
  customers: DocumentRow[]
  files: DocumentRow[]
  approval_requests: DocumentRow[]
  stamp_models: DocumentRow[]
  erasure_runs: DocumentRow[]
}

/** The kinds of record a spec looks up by id. */
type RecordKind = 'orders' | 'customers' | 'files' | 'stamp_models' | 'erasure_runs'

/** The ids of every exported entry. */
export function exportedEntryIds(document: AuditExportDocument): string[] {
  return document.entries.map(entry => entry.id)
}

/** The ids of the exported entries about one order. */
export function exportedEntryIdsOfOrder(document: AuditExportDocument, orderId: string): string[] {
  return document.entries.filter(entry => entry.order_id === orderId).map(entry => entry.id)
}

/** The transaction an exported entry is named as, or undefined when the entry is not in the document. */
export function transactionOf(document: AuditExportDocument, entryId: string): string | undefined {
  return document.entries.find(entry => entry.id === entryId)?.transaction_name
}

/** The ids of the document's records of one kind. */
export function recordIds(document: AuditExportDocument, kind: RecordKind): string[] {
  return document[kind].map(row => row.id)
}

/** The typed spec of an exported product (its child row), or undefined when the product is not in the document. */
export function productSpec(document: AuditExportDocument, productId: string): Record<string, unknown> | undefined {
  return document.products.find(product => product.id === productId)?.specification.spec
}

/** An exported approval round, as the document holds it, or undefined when the round is not in it. */
export function exportedApprovalRequest(document: AuditExportDocument, requestId: string): DocumentRow | undefined {
  return document.approval_requests.find(request => request.id === requestId)
}

/** The column of an approval round that holds its link token's hash. */
export const TOKEN_HASH_COLUMN = 'token_hash'
