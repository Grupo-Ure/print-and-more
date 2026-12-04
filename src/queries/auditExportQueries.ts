import { useMutation } from '@tanstack/react-query'
import type { AuditExportDocument } from '../lib/auditExport/document'
import { auditExportService, type AuditExportRequest } from '../services/auditExportService'

/**
 * Produces one export's document. A mutation rather than a query: an export
 * is an action the admin takes, read once and saved as a file, never cached
 * or refetched.
 */
export function useAuditExport() {
  return useMutation<AuditExportDocument, Error, AuditExportRequest>({
    mutationFn: request => auditExportService.fetchDocument(request),
  })
}
