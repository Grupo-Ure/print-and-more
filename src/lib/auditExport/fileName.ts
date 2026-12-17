import type { TFunction } from 'i18next'
import type { AuditExportPeriod } from './period'

/** `business-audit-export_<from>_<to>.<extension>` in the user's language, the same stem for every format. */
export function auditExportFileName(t: TFunction, { from, to }: AuditExportPeriod, extension: string): string {
  return t('auditExport.fileName', { from, to, extension })
}
