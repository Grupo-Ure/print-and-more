/**
 * The nine groups of the Notion list *GoBD business transactions*, in its
 * order: what the admin narrows a business audit export by. Which event
 * falls in which group is the database's (`fn_audit_export_class`); the app
 * holds only the keys it sends and the labels it shows.
 */
export const AUDIT_EXPORT_GROUPS = [
  {
    key: 'order_lifecycle',
    label: 'Order lifecycle',
    description: 'Created, taken into processing, finished, billed, closed in cash, reopened, cancelled',
  },
  {
    key: 'order_terms',
    label: 'Order terms',
    description: 'Deadline, delivery, priority, payment method and billing note changed',
  },
  {
    key: 'products',
    label: 'Products',
    description: 'Created, specification changed, settings changed, released, done, cancelled',
  },
  {
    key: 'customer_approval',
    label: 'Customer approval',
    description: 'Proofs sent, approved, changes requested, expired, withdrawn',
  },
  {
    key: 'worked_time',
    label: 'Worked time',
    description: 'Time logged on a product',
  },
  {
    key: 'files',
    label: 'Files',
    description: 'Added to an order, renamed, role changed',
  },
  {
    key: 'customers',
    label: 'Customers',
    description: 'Created and changed',
  },
  {
    key: 'correspondence',
    label: 'Correspondence',
    description: 'Mails sent about an order',
  },
  {
    key: 'stock',
    label: 'Stock',
    description: 'Booked by hand and deducted by a release',
  },
] as const

/** One group's key, as `export_business_audit` takes it. */
export type AuditExportGroup = (typeof AUDIT_EXPORT_GROUPS)[number]['key']

/** Every group's key: what an export holds unless the admin leaves some out. */
export const ALL_AUDIT_EXPORT_GROUPS: AuditExportGroup[] = AUDIT_EXPORT_GROUPS.map(group => group.key)
