import type { Json, Tables } from '../../types/supabase'
import type { AuditExportGroup } from './groups'

/** One exported entry: the `history` row, with the name the transaction list gives it and its group. */
export type AuditExportEntry = Tables<'history'> & {
  transaction_name: string
  group_key: AuditExportGroup
}

/** One exported product, with its specification as `fn_product_snapshot` serialises it. */
export type AuditExportProduct = Tables<'products'> & { specification: Json }

/** One exported approval round: the row without the link's secret and without where the customer answered from. */
export type AuditExportApprovalRequest = Omit<
  Tables<'product_approval_requests'>,
  'token_hash' | 'responded_ip' | 'responded_user_agent'
>

/** One exported textile variant, with the names of its model and brand. */
export type AuditExportTextileVariant = Tables<'textile_variants'> & { model_name: string; brand_name: string }

/** Everything the document holds besides its statement, by key. */
export type AuditExportRecords = {
  entries: AuditExportEntry[]
  orders: Tables<'orders'>[]
  products: AuditExportProduct[]
  customers: Tables<'customers'>[]
  files: Tables<'files'>[]
  product_files: Tables<'product_files'>[]
  time_logs: Tables<'product_time_logs'>[]
  approval_requests: AuditExportApprovalRequest[]
  approval_request_files: Tables<'product_approval_request_files'>[]
  sent_emails: Tables<'sent_emails'>[]
  stamp_models: Tables<'stamp_models'>[]
  textile_variants: AuditExportTextileVariant[]
  users: { id: string; name: string }[]
  erasure_runs: Tables<'record_erasure_runs'>[]
}

/** The document's head: who produced it and when, what it covers, and how many rows of each kind it holds. */
export type AuditExportStatement = {
  produced_at: string
  /** Null when the service role produced it, which has no user. */
  produced_by: { id: string; name: string } | null
  from: string
  to: string
  groups: AuditExportGroup[]
  groups_left_out: AuditExportGroup[]
  counts: Record<keyof AuditExportRecords, number>
}

/** What `export_business_audit` returns for one export; every file format is built from it. */
export type AuditExportDocument = AuditExportRecords & { statement: AuditExportStatement }
