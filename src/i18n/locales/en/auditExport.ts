/** The business audit export: its page, its PDF and its file's name. "Transaction" is the GoBD's business transaction. */
export const auditExport = {
  intro:
    'The business records and their transaction record for a period, as a file to hand to a tax auditor. Every order a transaction in the period belongs to is exported whole, as it stands today.',
  adminOnly: 'The business audit export requires an admin account.',
  period: 'Period',
  periodHint: "Whole days, both included, in the shop's time zone.",
  transactions: 'Transactions',
  transactionsHint:
    'The groups of the transaction list to export. Leaving one out narrows the export, and the file says so.',
  narrowed: 'Narrowed export: the file states which groups were left out.',
  format: 'Format',
  formatHint:
    'JSON holds the whole document in one file. CSV is one table per kind of record, with the statement, in a .zip archive. PDF is the readable account: the statement and every transaction, worded as on the History page.',
  submit: 'Export',
  failed: 'The export could not be produced',
  done: 'Exported {transactions}, {orders}, {customers}.',
  transactionCount_one: '{count} transaction',
  transactionCount_other: '{count} transactions',
  /** Without spaces or umlauts: it names a file. */
  fileName: 'business-audit-export_{from}_{to}.{extension}',
  /** The groups of transactions. One named like its records or by a glossary term is not here. */
  group: {
    orderLifecycle: 'Order lifecycle',
    orderTerms: 'Order terms',
    workedTime: 'Worked time',
    correspondence: 'Correspondence',
  },
  /** What each group holds, under its name. */
  groupHint: {
    orderLifecycle: 'Created, taken into processing, finished, billed, closed in cash, reopened, cancelled',
    orderTerms: 'Deadline, delivery, priority, payment method and billing note changed',
    products: 'Created, specification changed, settings changed, released, done, cancelled',
    customerApproval: 'Proofs sent, approved, changes requested, expired, withdrawn',
    workedTime: 'Time logged on a product',
    files: 'Added to an order, renamed, role changed',
    customers: 'Created and changed',
    correspondence: 'Mails sent about an order',
    stock: 'Booked by hand and deducted by a release',
  },
  /** The kinds of records an export holds. */
  record: {
    products: 'Products',
    customers: 'Customers',
    files: 'Files',
    fileLinks: 'File links',
    timeLogs: 'Time logs',
    approvalRounds: 'Approval rounds',
    approvalRoundFiles: 'Approval round files',
    sentMails: 'Sent mails',
    stampModels: 'Stamp models',
    textileVariants: 'Textile variants',
    people: 'People',
    erasureRuns: 'Record erasure runs',
  },
  /** The head of the PDF. */
  statement: {
    period: 'Period: {from} to {to}',
    produced: 'Produced: {datetime} by {producer}',
    system: 'the system',
    exported: 'Transactions exported: {groups}',
    leftOut: 'Left out: {groups}',
    noGroups: 'none',
    fullContent:
      "This PDF lists the transactions. The records' full content is in the JSON and CSV exports of the same period.",
  },
  /** The tables of the PDF. */
  table: {
    inThisExport: 'In this export',
    rows: 'Rows',
    date: 'Date',
    transaction: 'Transaction',
    record: 'Record',
    person: 'Person',
    entry: 'Entry',
  },
  page: 'Page {page} of {total}',
} as const
