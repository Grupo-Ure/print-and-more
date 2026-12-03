import { expect, test } from '../fixtures/approvals'
import { CHANGES_REQUESTED_REQUEST } from '../fixtures/approvalRequests'
import { IN_PROGRESS_ORDER, SETTINGS_CHANGED_HISTORY_EVENT } from '../fixtures/orders'
import { PRODUCT_DONE, PRODUCT_IN_PREPRESS, STAMP_PRODUCT_IN_PREPRESS_IN_STOCK } from '../fixtures/products'
import {
  BILLED_LONG_AGO_ORDER,
  DUE_YEARS_AGO,
  KEPT_YEARS_AGO,
  LONG_AGO_CREATED_YEARS,
  NOTHING_ERASED,
  ONE_ORDER_ERASED,
  TIME_LOG_MINUTES,
  erasedCounts,
  yearsAgo,
} from '../fixtures/recordErasure'
import {
  IN_STOCK_MODEL_STOCK_AFTER_INBOUND,
  IN_STOCK_STAMP_MODEL,
  INBOUND_BOOKING_OF_IN_STOCK_MODEL,
  STOCK_BOOKED_HISTORY_EVENT,
} from '../fixtures/stamps'
import { TEST_USERS } from '../fixtures/users'

// The daily record erasure, run on demand through the runner's connection the
// way the cron job runs it; the outcome is read back the same way. A record
// is due by the calendar year of its last change, so each test dates its
// records back: due when that year lies one beyond the period, kept when it
// is the oldest the period still covers. The period is the setting's shipped
// default (`recordRetentionSettings` writes it before every test). A run
// erases everything due in the database, so only records meant for it are
// dated back.

// ── Orders ────────────────────────────────────────────────────────────────

test.describe('billed order last changed eleven years ago, done product with a file and a time log', () => {
  test.use({ orderSeed: BILLED_LONG_AGO_ORDER, productSeed: PRODUCT_DONE })

  test('REC-ERA-001 running the erasure erases the order with everything that belongs to it', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    order,
    product,
    orderFile,
  }) => {
    // Setup — the file attached to the product and time logged on it, then the whole record dated back.
    await database.attachFileToProduct(product.id, orderFile.id)
    await database.createTimeLog(product.id, TEST_USERS.employee, TIME_LOG_MINUTES)
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert — the order, its product, file, time log and history entries are gone.
    expect(await database.orderExists(order.id)).toBe(false)
    expect(await database.productExists(product.id)).toBe(false)
    expect(await database.fileExists(orderFile.id)).toBe(false)
    expect(await database.timeLogCount(product.id)).toBe(0)
    expect(await database.orderHistoryIds(order.id)).toEqual([])
  })
})

test.describe('order created fifteen years ago, last changed ten years ago', () => {
  test('REC-ERA-002 running the erasure keeps the order', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    order,
  }) => {
    // Setup — the record dated to its creation, then one change in the oldest year the period covers.
    await database.backdateOrderRecord(order.id, yearsAgo(LONG_AGO_CREATED_YEARS))
    const lastChange = await database.createHistoryEntry(order.id, SETTINGS_CHANGED_HISTORY_EVENT)
    await database.backdateHistoryEntry(lastChange, yearsAgo(KEPT_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert
    expect(await database.orderExists(order.id)).toBe(true)
  })
})

test.describe('order last changed eleven years ago, stamp product released with stock', () => {
  test.use({ orderSeed: IN_PROGRESS_ORDER, productSeed: STAMP_PRODUCT_IN_PREPRESS_IN_STOCK })

  test('REC-ERA-003 running the erasure erases the order with the deduction its release booked', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    order,
    product,
  }) => {
    // Setup — the release books the deduction against the model; then the record dated back.
    await database.releaseToProductionAs(TEST_USERS.employee, product.id)
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert — the order is gone, and with it the model's deduction entry.
    expect(await database.orderExists(order.id)).toBe(false)
    expect(await database.stampStockDeductions(IN_STOCK_STAMP_MODEL.id)).toEqual([])
  })
})

test.describe('cancelled order last changed eleven years ago, product with an approval round and its stored proof', () => {
  test.use({ orderSeed: IN_PROGRESS_ORDER, productSeed: PRODUCT_IN_PREPRESS, approvalRequestSeed: CHANGES_REQUESTED_REQUEST })

  test('REC-ERA-004 running the erasure erases the approval round', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    order,
    approvalRequest,
    approvalProof: _stored,
  }) => {
    // Setup — the order cancelled as an admin would, then the record dated back.
    await database.cancelOrderAs(TEST_USERS.admin, order.id)
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert
    expect(await database.approvalRequestExists(approvalRequest.id)).toBe(false)
  })

  test("REC-ERA-005 running the erasure removes the round's proof copy from the bucket", async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    order,
    approvalRequest,
    approvalProof: _stored,
  }) => {
    // Setup — the order cancelled as an admin would, then the record dated back.
    await database.cancelOrderAs(TEST_USERS.admin, order.id)
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert — the bucket delete goes out once the run has committed, so the bucket is polled.
    await expect.poll(() => database.approvalProofStored(approvalRequest.storagePath)).toBe(false)
  })
})

// ── Customers ─────────────────────────────────────────────────────────────

test.describe('customer and their only order, both last changed eleven years ago', () => {
  test('REC-ERA-006 running the erasure erases the customer with the order', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    customer,
    order,
  }) => {
    // Setup
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))
    await database.backdateCustomerRecord(customer.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert
    expect(await database.customerExists(customer.id)).toBe(false)
  })
})

test.describe('customer last changed eleven years ago, with an order of today', () => {
  test('REC-ERA-007 running the erasure keeps the customer', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    customer,
    order: _current,
  }) => {
    // Setup — only the customer is dated back; the order keeps today's date.
    await database.backdateCustomerRecord(customer.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert
    expect(await database.customerExists(customer.id)).toBe(true)
  })
})

// ── Stock bookings ────────────────────────────────────────────────────────

test.describe('stock booked into a stamp model eleven years ago', () => {
  test('REC-ERA-008 running the erasure erases the booking', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
  }) => {
    // Setup — booked as an admin would on the stock page, then the booking dated back.
    await database.bookStockAs(TEST_USERS.admin, INBOUND_BOOKING_OF_IN_STOCK_MODEL)
    const [booking] = await database.stampStockEntries(IN_STOCK_STAMP_MODEL.id, STOCK_BOOKED_HISTORY_EVENT)
    await database.backdateHistoryEntry(booking.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert
    expect(await database.historyEntryExists(booking.id)).toBe(false)
  })

  test("REC-ERA-009 running the erasure leaves the model's stock as the booking left it", async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
  }) => {
    // Setup — booked as an admin would on the stock page, then the booking dated back.
    await database.bookStockAs(TEST_USERS.admin, INBOUND_BOOKING_OF_IN_STOCK_MODEL)
    const [booking] = await database.stampStockEntries(IN_STOCK_STAMP_MODEL.id, STOCK_BOOKED_HISTORY_EVENT)
    await database.backdateHistoryEntry(booking.id, yearsAgo(DUE_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert
    expect(await database.stampModelStock(IN_STOCK_STAMP_MODEL.id)).toBe(IN_STOCK_MODEL_STOCK_AFTER_INBOUND)
  })
})

test.describe('stock booked into a stamp model ten years ago', () => {
  test('REC-ERA-010 running the erasure keeps the booking', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
  }) => {
    // Setup — booked as an admin would on the stock page, then the booking dated back.
    await database.bookStockAs(TEST_USERS.admin, INBOUND_BOOKING_OF_IN_STOCK_MODEL)
    const [booking] = await database.stampStockEntries(IN_STOCK_STAMP_MODEL.id, STOCK_BOOKED_HISTORY_EVENT)
    await database.backdateHistoryEntry(booking.id, yearsAgo(KEPT_YEARS_AGO))

    // Act
    await recordErasure.run()

    // Assert
    expect(await database.historyEntryExists(booking.id)).toBe(true)
  })
})

// ── Mails about no order ──────────────────────────────────────────────────

test.describe('mail about no order sent eleven years ago', () => {
  test('REC-ERA-011 running the erasure erases the mail', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    orderlessSentEmail,
  }) => {
    // Act
    await recordErasure.run()

    // Assert
    expect(await database.sentEmailExists(orderlessSentEmail)).toBe(false)
  })
})

// ── The record of a run ───────────────────────────────────────────────────

test.describe('billed order last changed eleven years ago, done product with a file', () => {
  test.use({ orderSeed: BILLED_LONG_AGO_ORDER, productSeed: PRODUCT_DONE })

  test('REC-ERA-012 running the erasure records how many records of each kind it erased', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    order,
    product,
    orderFile,
  }) => {
    // Setup — the file attached to the product, the record dated back, and its entries counted.
    await database.attachFileToProduct(product.id, orderFile.id)
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))
    const entriesOfOrder = (await database.orderHistoryIds(order.id)).length

    // Act
    const run = await recordErasure.run()

    // Assert — one order with its product and file, and every entry it had.
    expect(erasedCounts(run)).toEqual({ ...ONE_ORDER_ERASED, history_entries: entriesOfOrder })
  })

  test('REC-ERA-013 running the erasure again the same day records a run that erased nothing', async ({
    database,
    recordErasure,
    recordRetentionSettings: _period,
    order,
  }) => {
    // Setup — the record dated back, and erased by the day's first run.
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))
    await recordErasure.run()

    // Act
    const secondRun = await recordErasure.run()

    // Assert
    expect(erasedCounts(secondRun)).toEqual(NOTHING_ERASED)
  })
})
