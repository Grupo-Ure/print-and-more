import { expect, test } from '../fixtures/approvals'
import { CHANGES_REQUESTED_REQUEST, CHANGES_REQUESTED_STATUS } from '../fixtures/approvalRequests'
import {
  ALL_GROUPS,
  ALL_HISTORY_EVENTS,
  GROUPS_WITHOUT_STOCK,
  INSUFFICIENT_PRIVILEGE,
  ORDER_CANCELLED_TRANSACTION,
  ORDER_DEADLINE_CHANGED_TRANSACTION,
  PRODUCT_SETTINGS_CHANGED_TRANSACTION,
  STOCK_GROUP,
  TOKEN_HASH_COLUMN,
  dayBeforeThePeriod,
  exportedApprovalRequest,
  exportedEntryIds,
  exportedEntryIdsOfOrder,
  productSpec,
  recordIds,
  todaysPeriod,
  transactionOf,
} from '../fixtures/auditExport'
import { ASSIGNEE_CHANGED_HISTORY_EVENT } from '../fixtures/departments'
import {
  IN_PROGRESS_ORDER,
  ORDER_ARCHIVED_HISTORY_EVENT,
  ORDER_CANCELLED_HISTORY_EVENT,
  ORDER_CREATED_HISTORY_EVENT,
  SETTINGS_CHANGED_HISTORY_EVENT,
  nextOrderDeadline,
} from '../fixtures/orders'
import { OTHER_PRODUCT_FORM, PRODUCT_IN_PREPRESS } from '../fixtures/products'
import { IN_STOCK_STAMP_MODEL, INBOUND_BOOKING_OF_IN_STOCK_MODEL, STOCK_BOOKED_HISTORY_EVENT } from '../fixtures/stamps'
import { TEST_USERS } from '../fixtures/users'

// The document `export_business_audit` returns, asked for as the admin the
// way the export page asks for it; what it holds is read out of the returned
// document. Every entry a test writes falls on today, so each test exports
// today's period. The export reads the whole database, so a test looks for
// its own records in the document, never at how many there are.

// ── An order and its record ───────────────────────────────────────────────

test.describe('order with a product and a file, created today', () => {
  test("AUD-EXP-001 exporting today's period holds every entry of the order", async ({
    database,
    order,
    product: _product,
    orderFile: _file,
  }) => {
    // Setup
    const entriesOfOrder = await database.orderHistoryIds(order.id)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    const exportedEntriesOfOrder = exportedEntryIdsOfOrder(document, order.id)
    expect(new Set(exportedEntriesOfOrder)).toEqual(new Set(entriesOfOrder))
  })

  test("AUD-EXP-002 exporting today's period holds the order", async ({ database, order }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(recordIds(document, 'orders')).toContain(order.id)
  })

  test("AUD-EXP-003 exporting today's period holds the order's product with its specification", async ({
    database,
    product,
  }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    const spec = productSpec(document, product.id)
    expect(spec?.description).toBe(OTHER_PRODUCT_FORM.description)
  })

  test("AUD-EXP-004 exporting today's period holds the order's customer", async ({ database, customer, order: _order }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(recordIds(document, 'customers')).toContain(customer.id)
  })

  test("AUD-EXP-005 exporting today's period holds the order's file", async ({ database, orderFile }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(recordIds(document, 'files')).toContain(orderFile.id)
  })
})

// ── The period ────────────────────────────────────────────────────────────

test.describe('order whose creation is dated the day before the period', () => {
  test("AUD-EXP-006 exporting today's period leaves the entry out", async ({ database, order }) => {
    // Setup — only the creation entry is dated back.
    const [creation] = await database.orderHistoryIds(order.id, ORDER_CREATED_HISTORY_EVENT)
    await database.backdateHistoryEntry(creation, dayBeforeThePeriod())

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(exportedEntryIds(document)).not.toContain(creation)
  })
})

test.describe('order whose whole record is dated the day before the period', () => {
  test("AUD-EXP-007 exporting today's period leaves the order out", async ({ database, order }) => {
    // Setup — the order and every entry about it dated back.
    await database.backdateOrderRecord(order.id, dayBeforeThePeriod())

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(recordIds(document, 'orders')).not.toContain(order.id)
  })
})

// ── Transaction names ─────────────────────────────────────────────────────

test.describe('order whose deadline was changed today', () => {
  test('AUD-EXP-008 exporting the change names it as the order deadline changed', async ({ database, order }) => {
    // Setup — the change writes one SETTINGS_CHANGED entry naming the deadline.
    await database.updateOrderDeadline(order.id, nextOrderDeadline())
    const [change] = await database.orderHistoryIds(order.id, SETTINGS_CHANGED_HISTORY_EVENT)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(transactionOf(document, change)).toBe(ORDER_DEADLINE_CHANGED_TRANSACTION)
  })
})

test.describe('product given a deadline of its own today', () => {
  test("AUD-EXP-009 exporting the change names it as the product's settings changed", async ({ database, product }) => {
    // Setup — the change writes one SETTINGS_CHANGED entry on the product.
    await database.updateProductDeadline(product.id, nextOrderDeadline())
    const [change] = await database.productHistoryIds(product.id, SETTINGS_CHANGED_HISTORY_EVENT)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(transactionOf(document, change)).toBe(PRODUCT_SETTINGS_CHANGED_TRANSACTION)
  })
})

test.describe('order cancelled today', () => {
  test('AUD-EXP-010 exporting the cancellation names it as the order cancelled', async ({ database, order }) => {
    // Setup — cancelled as an admin would from the header.
    await database.cancelOrderAs(TEST_USERS.admin, order.id)
    const [cancellation] = await database.orderHistoryIds(order.id, ORDER_CANCELLED_HISTORY_EVENT)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(transactionOf(document, cancellation)).toBe(ORDER_CANCELLED_TRANSACTION)
  })
})

// ── Entries that are not exported ─────────────────────────────────────────

test.describe('product assigned today', () => {
  test('AUD-EXP-011 exporting the period leaves the assignment out', async ({ database, product }) => {
    // Setup
    await database.assignProduct(product.id, TEST_USERS.employee)
    const [assignment] = await database.productHistoryIds(product.id, ASSIGNEE_CHANGED_HISTORY_EVENT)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(exportedEntryIds(document)).not.toContain(assignment)
  })
})

test.describe('order archived today', () => {
  test('AUD-EXP-012 exporting the period leaves the archiving out', async ({ database, order }) => {
    // Setup
    await database.archiveOrder(order.id)
    const [archiving] = await database.orderHistoryIds(order.id, ORDER_ARCHIVED_HISTORY_EVENT)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(exportedEntryIds(document)).not.toContain(archiving)
  })
})

// ── Stock bookings and the groups ─────────────────────────────────────────

test.describe('stock booked into a stamp model today', () => {
  test('AUD-EXP-013 exporting with the stock group left out leaves the booking out', async ({ database }) => {
    // Setup — booked as an admin would on the stock page.
    await database.bookStockAs(TEST_USERS.admin, INBOUND_BOOKING_OF_IN_STOCK_MODEL)
    const [booking] = await database.stampStockEntries(IN_STOCK_STAMP_MODEL.id, STOCK_BOOKED_HISTORY_EVENT)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), GROUPS_WITHOUT_STOCK)

    // Assert
    expect(exportedEntryIds(document)).not.toContain(booking.id)
  })

  test('AUD-EXP-014 exporting with the stock group left out states it as left out', async ({ database }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), GROUPS_WITHOUT_STOCK)

    // Assert
    expect(document.statement.groups_left_out).toEqual([STOCK_GROUP])
  })

  test('AUD-EXP-015 exporting the period holds the booking, which names no order', async ({ database }) => {
    // Setup — booked as an admin would on the stock page.
    await database.bookStockAs(TEST_USERS.admin, INBOUND_BOOKING_OF_IN_STOCK_MODEL)
    const [booking] = await database.stampStockEntries(IN_STOCK_STAMP_MODEL.id, STOCK_BOOKED_HISTORY_EVENT)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(exportedEntryIds(document)).toContain(booking.id)
  })

  test("AUD-EXP-016 exporting the period holds the booking's stamp model", async ({ database }) => {
    // Setup — booked as an admin would on the stock page.
    await database.bookStockAs(TEST_USERS.admin, INBOUND_BOOKING_OF_IN_STOCK_MODEL)

    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(recordIds(document, 'stamp_models')).toContain(IN_STOCK_STAMP_MODEL.id)
  })
})

// ── Approval rounds ───────────────────────────────────────────────────────

test.describe('product with an approval round sent back with changes', () => {
  test.use({ orderSeed: IN_PROGRESS_ORDER, productSeed: PRODUCT_IN_PREPRESS, approvalRequestSeed: CHANGES_REQUESTED_REQUEST })

  test("AUD-EXP-017 exporting the period holds the round with the customer's decision", async ({
    database,
    approvalRequest,
  }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    const round = exportedApprovalRequest(document, approvalRequest.id)
    expect(round?.status).toBe(CHANGES_REQUESTED_STATUS)
  })

  test("AUD-EXP-018 exporting the period holds the round without its link token's hash", async ({
    database,
    approvalRequest,
  }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    const round = exportedApprovalRequest(document, approvalRequest.id)
    expect(round).toBeDefined()
    expect(round).not.toHaveProperty(TOKEN_HASH_COLUMN)
  })
})

// ── Erasure runs ──────────────────────────────────────────────────────────

test.describe('erasure run recorded on the first of January', () => {
  test("AUD-EXP-019 exporting today's period holds the run", async ({ database, erasureRun }) => {
    // Act
    const document = await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

    // Assert
    expect(recordIds(document, 'erasure_runs')).toContain(erasureRun.id)
  })
})

// ── Who may export, and what exporting changes ────────────────────────────

test('AUD-EXP-020 asking for the export as an employee is refused', async ({ database }) => {
  // Act
  const { error } = await database.tryExportBusinessAuditAs(TEST_USERS.employee, todaysPeriod(), ALL_GROUPS)

  // Assert
  expect(error?.code).toBe(INSUFFICIENT_PRIVILEGE)
})

test('AUD-EXP-021 every history event is classified as exported or not', async ({ database }) => {
  // Act
  const unclassified = await database.unclassifiedHistoryEvents(ALL_HISTORY_EVENTS)

  // Assert
  expect(unclassified).toEqual([])
})

test('AUD-EXP-022 exporting the period writes no history entry', async ({ database, order: _order }) => {
  // Setup — the order gives the period an entry to export.
  const entriesBefore = await database.historyTotal()

  // Act
  await database.exportBusinessAuditAs(TEST_USERS.admin, todaysPeriod(), ALL_GROUPS)

  // Assert
  const entriesAfter = await database.historyTotal()
  expect(entriesAfter).toBe(entriesBefore)
})
