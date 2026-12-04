import type { AuditExportPeriod } from './period'

/** `business-audit-export_<from>_<to>.<extension>`, the same stem for every format. */
export function auditExportFileName({ from, to }: AuditExportPeriod, extension: string): string {
  return `business-audit-export_${from}_${to}.${extension}`
}
