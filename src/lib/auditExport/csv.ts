import { CSV_COLUMNS } from './columns'
import type { AuditExportDocument, AuditExportRecords, AuditExportStatement } from './document'

/** Marks the file as UTF-8 for spreadsheet programs, which otherwise read umlauts in the system's code page. */
const BYTE_ORDER_MARK = '﻿'

/** The separator German spreadsheet programs and audit software read without set-up. */
const SEPARATOR = ';'

const LINE_END = '\r\n'

/** A value that holds the separator, a quote or a line break is quoted, its quotes doubled. */
const NEEDS_QUOTES = /[;"\r\n]/

/**
 * One cell: empty for no value, JSON text for a nested one (an entry's
 * `meta`, a product's `specification`), the value as written otherwise —
 * dates and times stay in the ISO 8601 the database writes.
 */
function cell(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value)
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** One line of cells. */
function line(cells: unknown[]): string {
  return cells.map(cell).join(SEPARATOR)
}

/** A whole file: the header line, then one line per row, each ended by a line break. */
export function csvFile(columns: string[], rows: Record<string, unknown>[]): string {
  const lines = [line(columns), ...rows.map(row => line(columns.map(column => row[column])))]
  return BYTE_ORDER_MARK + lines.map(text => text + LINE_END).join('')
}

/** The statement as a two-column file: one line per field, and one per kind of record with its count. */
function statementCsv(statement: AuditExportStatement): string {
  const rows: Record<string, unknown>[] = [
    { field: 'produced_at', value: statement.produced_at },
    { field: 'produced_by_id', value: statement.produced_by?.id ?? null },
    { field: 'produced_by_name', value: statement.produced_by?.name ?? null },
    { field: 'from', value: statement.from },
    { field: 'to', value: statement.to },
    { field: 'groups', value: statement.groups.join(',') },
    { field: 'groups_left_out', value: statement.groups_left_out.join(',') },
    ...Object.entries(statement.counts).map(([kind, count]) => ({ field: `count_${kind}`, value: count })),
  ]
  return csvFile(['field', 'value'], rows)
}

/** The archive's files by name: `statement.csv`, then one file per kind of record, named by its key. */
export function auditExportCsvFiles(document: AuditExportDocument): Record<string, string> {
  const files: Record<string, string> = { 'statement.csv': statementCsv(document.statement) }
  for (const kind of Object.keys(CSV_COLUMNS) as (keyof AuditExportRecords)[]) {
    files[`${kind}.csv`] = csvFile(CSV_COLUMNS[kind], document[kind])
  }
  return files
}
