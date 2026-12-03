import { supabase } from '../supabase'
import type { AuditExportDocument } from '../lib/auditExport/document'
import type { AuditExportGroup } from '../lib/auditExport/groups'
import type { AuditExportPeriod } from '../lib/auditExport/period'

/** What one export asks for: the period and the groups left on. */
export type AuditExportRequest = {
  period: AuditExportPeriod
  groups: AuditExportGroup[]
}

/**
 * The business audit export: `export_business_audit` assembles the whole
 * document in one read-only call — admins only, which the function checks
 * itself. The app formats what comes back.
 */
class AuditExportService {
  async fetchDocument({ period, groups }: AuditExportRequest): Promise<AuditExportDocument> {
    const { data, error } = await supabase.rpc('export_business_audit', {
      p_from: period.from,
      p_to: period.to,
      p_groups: groups,
    })
    if (error) throw error
    // The function is typed as returning JSON; its shape is the document the migration builds.
    return data as unknown as AuditExportDocument
  }
}

export const auditExportService = new AuditExportService()
