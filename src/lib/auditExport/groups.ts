/**
 * The nine groups of the Notion list *GoBD business transactions*, in its
 * order: what the admin narrows a business audit export by. Which event
 * falls in which group is the database's (`fn_audit_export_class`); the app
 * holds only the keys it sends and the texts it shows for them.
 */
export const AUDIT_EXPORT_GROUPS = [
  { key: 'order_lifecycle', labelKey: 'auditExport.group.orderLifecycle', hintKey: 'auditExport.groupHint.orderLifecycle' },
  { key: 'order_terms', labelKey: 'auditExport.group.orderTerms', hintKey: 'auditExport.groupHint.orderTerms' },
  { key: 'products', labelKey: 'auditExport.record.products', hintKey: 'auditExport.groupHint.products' },
  { key: 'customer_approval', labelKey: 'glossary.fileRole.CUSTOMER_APPROVAL', hintKey: 'auditExport.groupHint.customerApproval' },
  { key: 'worked_time', labelKey: 'auditExport.group.workedTime', hintKey: 'auditExport.groupHint.workedTime' },
  { key: 'files', labelKey: 'auditExport.record.files', hintKey: 'auditExport.groupHint.files' },
  { key: 'customers', labelKey: 'auditExport.record.customers', hintKey: 'auditExport.groupHint.customers' },
  { key: 'correspondence', labelKey: 'auditExport.group.correspondence', hintKey: 'auditExport.groupHint.correspondence' },
  { key: 'stock', labelKey: 'glossary.term.stock', hintKey: 'auditExport.groupHint.stock' },
] as const

/** One group's key, as `export_business_audit` takes it. */
export type AuditExportGroup = (typeof AUDIT_EXPORT_GROUPS)[number]['key']

/** Every group's key: what an export holds unless the admin leaves some out. */
export const ALL_AUDIT_EXPORT_GROUPS: AuditExportGroup[] = AUDIT_EXPORT_GROUPS.map(group => group.key)
