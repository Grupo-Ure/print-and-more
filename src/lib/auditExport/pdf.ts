import type { TFunction } from 'i18next'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { Wording } from '../../i18n'
import type { HistoryRow } from '../../services/historyService'
import { formatDateTimeDe } from '../formatDate'
import { historyFileName, historyMeta, historySegments, segmentText, stockItemLabel } from '../historySentences'
import type { AuditExportDocument, AuditExportEntry, AuditExportRecords } from './document'
import { AUDIT_EXPORT_GROUPS, type AuditExportGroup } from './groups'

type PdfDoc = jsPDF & { lastAutoTable?: { finalY: number } }

const MARGIN = 12

/** A4 in landscape: the entries table needs the width. */
const PAGE_WIDTH = 297

const PAGE_HEIGHT = 210

/** How each kind of record is named in the statement's counts. */
const COUNT_LABEL_KEYS = {
  entries: 'auditExport.transactions',
  orders: 'glossary.term.orders',
  products: 'auditExport.record.products',
  customers: 'auditExport.record.customers',
  files: 'auditExport.record.files',
  product_files: 'auditExport.record.fileLinks',
  time_logs: 'auditExport.record.timeLogs',
  approval_requests: 'auditExport.record.approvalRounds',
  approval_request_files: 'auditExport.record.approvalRoundFiles',
  sent_emails: 'auditExport.record.sentMails',
  stamp_models: 'auditExport.record.stampModels',
  textile_variants: 'auditExport.record.textileVariants',
  users: 'auditExport.record.people',
  erasure_runs: 'auditExport.record.erasureRuns',
} as const satisfies { [Key in keyof AuditExportRecords]: string }

/** The PDF's font has no arrow, and one it lacks garbles the whole text it stands in. */
function withoutArrows(text: string): string {
  return text.replaceAll('→', '->')
}

/** A period's day as the shop writes it, `dd.MM.yyyy`, read from the `YYYY-MM-DD` the database returns. */
function dayText(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  return `${day}.${month}.${year}`
}

/** The groups' labels, in the list's order, or the word for none. */
function groupLabels(t: TFunction, keys: AuditExportGroup[]): string {
  const labels = AUDIT_EXPORT_GROUPS.filter(group => keys.includes(group.key)).map(group => t(group.labelKey))
  return labels.length > 0 ? labels.join(', ') : t('auditExport.statement.noGroups')
}

/** The records an entry may name, by id, so each row of the table can name them. */
type Lookups = {
  userNames: Map<string, string>
  orderNumbers: Map<string, string>
  productNumbers: Map<string, string>
  customerNames: Map<string, string>
  fileNames: Map<string, string>
  stampModels: Map<string, { name: string; color: string | null }>
  textileVariants: Map<string, { color: string; size: string; model_name: string }>
}

function lookupsOf(document: AuditExportDocument): Lookups {
  return {
    userNames: new Map(document.users.map(user => [user.id, user.name])),
    orderNumbers: new Map(document.orders.map(order => [order.id, order.order_number])),
    productNumbers: new Map(document.products.map(product => [product.id, product.product_number])),
    customerNames: new Map(document.customers.map(customer => [customer.id, customer.name])),
    fileNames: new Map(document.files.map(file => [file.id, file.display_name])),
    stampModels: new Map(document.stamp_models.map(model => [model.id, model])),
    textileVariants: new Map(document.textile_variants.map(variant => [variant.id, variant])),
  }
}

/** The entry in the shape the History page words it from. */
function historyRowOf(entry: AuditExportEntry, lookups: Lookups): HistoryRow {
  const model = entry.stamp_model_id ? lookups.stampModels.get(entry.stamp_model_id) : undefined
  const variant = entry.textile_variant_id ? lookups.textileVariants.get(entry.textile_variant_id) : undefined
  return {
    id: entry.id,
    event_type: entry.event_type,
    reason: entry.reason,
    meta: entry.meta,
    created_at: entry.created_at,
    product_id: entry.product_id,
    user_id: entry.user_id,
    stamp_models: model ? { name: model.name, color: model.color } : null,
    textile_variants: variant
      ? { color: variant.color, size: variant.size, textile_models: { name: variant.model_name } }
      : null,
  }
}

/** What the entry concerns, as the History page names it: the order, else the customer, the stock item or the file. */
function recordText(entry: AuditExportEntry, row: HistoryRow, lookups: Lookups, wording: Wording): string {
  if (entry.order_id) {
    return wording.t('history.record.order', { number: lookups.orderNumbers.get(entry.order_id) ?? entry.order_id })
  }
  if (entry.customer_id) return lookups.customerNames.get(entry.customer_id) ?? entry.customer_id
  if (entry.stamp_model_id || entry.textile_variant_id) return stockItemLabel(wording.t, row)
  if (entry.file_id) return lookups.fileNames.get(entry.file_id) ?? historyFileName(wording.t, historyMeta(row))
  return ''
}

/** One line of the entries table: when, which transaction, what it concerns, who, and the History page's sentence. */
function entryLine(entry: AuditExportEntry, lookups: Lookups, wording: Wording): string[] {
  const row = historyRowOf(entry, lookups)
  const productNumber = entry.product_id ? (lookups.productNumbers.get(entry.product_id) ?? null) : null
  const sentence = historySegments(row, productNumber, null, lookups.userNames, wording)
    .map(segment => segmentText(wording.t, segment))
    .join('')
  return [
    formatDateTimeDe(entry.created_at),
    entry.transaction_name,
    recordText(entry, row, lookups, wording),
    entry.user_id ? (lookups.userNames.get(entry.user_id) ?? entry.user_id) : wording.t('history.word.system'),
    withoutArrows(entry.reason ? `${sentence} — ${entry.reason}` : sentence),
  ]
}

/**
 * The PDF: the readable account of an export. The statement — the period,
 * who produced it and when, the groups exported and left out, how many rows
 * of each kind the export holds — then every exported transaction, oldest
 * first, worded as the History page words it. The records' full content is
 * in the JSON and CSV files. Pure: everything it prints is in the document and the wording.
 */
export function renderAuditExport(document: AuditExportDocument, wording: Wording): jsPDF {
  const { statement } = document
  const { t } = wording
  const lookups = lookupsOf(document)
  const doc: PdfDoc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(t('glossary.term.businessAuditExport'), MARGIN, MARGIN + 4)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  const producedBy = statement.produced_by?.name ?? t('auditExport.statement.system')
  const statementLines = [
    t('auditExport.statement.period', { from: dayText(statement.from), to: dayText(statement.to) }),
    t('auditExport.statement.produced', { datetime: formatDateTimeDe(statement.produced_at), producer: producedBy }),
    t('auditExport.statement.exported', { groups: groupLabels(t, statement.groups) }),
    t('auditExport.statement.leftOut', { groups: groupLabels(t, statement.groups_left_out) }),
    t('auditExport.statement.fullContent'),
  ]
  doc.text(statementLines, MARGIN, MARGIN + 12, { lineHeightFactor: 1.5 })

  autoTable(doc, {
    startY: MARGIN + 44,
    margin: { left: MARGIN, right: MARGIN },
    tableWidth: 90,
    head: [[t('auditExport.table.inThisExport'), t('auditExport.table.rows')]],
    body: (Object.keys(COUNT_LABEL_KEYS) as (keyof AuditExportRecords)[]).map(kind => [
      t(COUNT_LABEL_KEYS[kind]),
      String(statement.counts[kind]),
    ]),
    styles: { fontSize: 8, cellPadding: 1 },
    headStyles: { fillColor: [60, 60, 60] },
  })

  autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY ?? MARGIN + 44) + 8,
    margin: { left: MARGIN, right: MARGIN, bottom: MARGIN + 4 },
    head: [
      [
        t('auditExport.table.date'),
        t('auditExport.table.transaction'),
        t('auditExport.table.record'),
        t('auditExport.table.person'),
        t('auditExport.table.entry'),
      ],
    ],
    body: document.entries.map(entry => entryLine(entry, lookups, wording)),
    styles: { fontSize: 8, cellPadding: 1.2, overflow: 'linebreak' },
    headStyles: { fillColor: [60, 60, 60] },
    columnStyles: { 0: { cellWidth: 26 }, 1: { cellWidth: 52 }, 2: { cellWidth: 40 }, 3: { cellWidth: 32 } },
  })

  const pageCount = doc.getNumberOfPages()
  doc.setFontSize(8)
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.text(t('auditExport.page', { page, total: pageCount }), PAGE_WIDTH - MARGIN, PAGE_HEIGHT - MARGIN / 2, { align: 'right' })
  }

  return doc
}
