import type { AuditExportDocument } from './document'

/** The JSON file: the document itself, indented so it reads in a text editor. */
export function auditExportJson(document: AuditExportDocument): string {
  return JSON.stringify(document, null, 2)
}
