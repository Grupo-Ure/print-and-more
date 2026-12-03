import { strToU8, zipSync } from 'fflate'
import { auditExportCsvFiles } from './csv'
import type { AuditExportDocument } from './document'

/** The CSV export: every file of `auditExportCsvFiles`, compressed into one `.zip`. */
export function auditExportArchive(document: AuditExportDocument): Uint8Array {
  const files = auditExportCsvFiles(document)
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])))
}
