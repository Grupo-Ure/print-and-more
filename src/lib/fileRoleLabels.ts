import type { TFunction } from 'i18next'
import { glossaryLabel } from '../i18n/glossary'
import type { FileRole } from '../services/fileService'

/** The roles a file can be given, in picker order. */
export const FILE_ROLES: readonly FileRole[] = ['PRODUCTION_FILE', 'PREVIEW', 'CUSTOMER_APPROVAL', 'REFERENCE']

/** A file's role as the Files tab and the history name it. */
export function fileRoleLabel(t: TFunction, role: string): string {
  return glossaryLabel(t, 'fileRole', role)
}
