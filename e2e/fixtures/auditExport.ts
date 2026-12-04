import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import type { TestCustomer } from './customers'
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

/** The calendar year before this one: the period the export page starts with. Produced at call time. */
export function previousCalendarYear(): AuditExportPeriod {
  const year = new Date().getFullYear() - 1
  return { from: `${year}-01-01`, to: `${year}-12-31` }
}

/**
 * A period a spec picks in the calendar: 3 to 20 March of the previous year.
 * Both days lie inside March and away from its edges, so neither also shows
 * as an outside day of the month beside it. Produced at call time.
 */
export function pickedPeriod(): AuditExportPeriod {
  const year = new Date().getFullYear() - 1
  return { from: `${year}-03-03`, to: `${year}-03-20` }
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
  statement: {
    from: string
    to: string
    produced_by: { id: string; name: string } | null
    groups_left_out: AuditExportGroup[]
  }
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

// ── The page's file ───────────────────────────────────────────────────────

/** The format the page writes as a `.zip` of CSV files. */
export const CSV_FORMAT = 'csv'

/** The files a CSV archive holds: the statement, then one file per kind of record. */
export const ARCHIVE_FILE_NAMES = [
  'statement.csv',
  'entries.csv',
  'orders.csv',
  'products.csv',
  'customers.csv',
  'files.csv',
  'product_files.csv',
  'time_logs.csv',
  'approval_requests.csv',
  'approval_request_files.csv',
  'sent_emails.csv',
  'stamp_models.csv',
  'textile_variants.csv',
  'users.csv',
  'erasure_runs.csv',
]

/** A customer whose name holds the CSV separator and a quote — both must survive the archive unchanged. */
export const SEPARATOR_AND_QUOTE_CUSTOMER = {
  name: 'E2E Müller; "Print" & Co',
  email: 'separator-quote@e2e.local',
} as const satisfies TestCustomer

/** The byte-order mark each CSV file starts with. */
const BYTE_ORDER_MARK = '﻿'

/** A CSV archive the download wrote, read back as its files' text by name. */
export async function downloadedArchive(filePath: string): Promise<Record<string, string>> {
  const files = unzipSync(new Uint8Array(await readFile(filePath)))
  return Object.fromEntries(Object.entries(files).map(([name, bytes]) => [name, strFromU8(bytes)]))
}

/**
 * The rows of one CSV file, each keyed by the header's column names: a reader
 * for the export's own dialect — semicolons, double quotes doubled inside a
 * quoted value, CRLF line ends, a byte-order mark first.
 */
export function csvRows(text: string): Record<string, string>[] {
  const lines: string[][] = []
  let cells: string[] = []
  let value = ''
  let isQuoted = false
  const content = text.startsWith(BYTE_ORDER_MARK) ? text.slice(BYTE_ORDER_MARK.length) : text
  for (let index = 0; index < content.length; index += 1) {
    const character = content[index]
    if (isQuoted) {
      if (character === '"' && content[index + 1] === '"') {
        value += '"'
        index += 1
      } else if (character === '"') {
        isQuoted = false
      } else {
        value += character
      }
      continue
    }
    if (character === '"') isQuoted = true
    else if (character === ';') {
      cells.push(value)
      value = ''
    } else if (character === '\r' && content[index + 1] === '\n') {
      cells.push(value)
      lines.push(cells)
      cells = []
      value = ''
      index += 1
    } else value += character
  }
  const [header = [], ...rows] = lines
  return rows.map(row => Object.fromEntries(header.map((column, position) => [column, row[position] ?? ''])))
}

/** The format the page writes as a PDF. */
export const PDF_FORMAT = 'pdf'

/** The statement's line naming a period, as the PDF prints it: both days as `dd.MM.yyyy`. */
export function pdfPeriodLine({ from, to }: AuditExportPeriod): string {
  const day = (isoDate: string): string => isoDate.split('-').reverse().join('.')
  return `Period: ${day(from)} to ${day(to)}`
}

/** How the PDF's entries table names the order an entry concerns. */
export function pdfOrderRecord(orderNumber: string): string {
  return `Order ${orderNumber}`
}

/** A text-showing operator's string in an uncompressed PDF content stream: `(…) Tj`. */
const PDF_TEXT_STRING = /\(((?:\\.|[^\\)])*)\)\s*Tj/g

/**
 * The text a downloaded PDF shows, one string per line, read straight from
 * its content streams: the app writes the PDF uncompressed, with the standard
 * fonts, so each piece of text is a literal string there.
 */
export async function downloadedPdfText(filePath: string): Promise<string> {
  const content = (await readFile(filePath)).toString('latin1')
  return [...content.matchAll(PDF_TEXT_STRING)].map(([, text]) => text.replace(/\\(.)/g, '$1')).join('\n')
}

/** The document a JSON export saved, read back from the file the download wrote. */
export async function downloadedDocument(filePath: string): Promise<AuditExportDocument> {
  const content = await readFile(filePath, 'utf8')
  // The file is the document the database returned, written out as JSON by the page.
  return JSON.parse(content) as AuditExportDocument
}
