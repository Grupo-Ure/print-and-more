import { expect, test } from '../fixtures/orders'
import {
  ARCHIVE_FILE_NAMES,
  CSV_FORMAT,
  PDF_FORMAT,
  SEPARATOR_AND_QUOTE_CUSTOMER,
  STOCK_GROUP,
  csvRows,
  downloadedArchive,
  downloadedDocument,
  downloadedPdfText,
  pdfOrderRecord,
  pdfPeriodLine,
  pickedPeriod,
  previousCalendarYear,
  todaysPeriod,
} from '../fixtures/auditExport'
import { TEST_USERS } from '../fixtures/users'

// The Business Audit Export page, reached from the account menu. An export
// downloads the file the page builds from the database's document; the tests
// read the downloaded file back. What the document holds is the database's
// and is tested in compliance/audit-export.spec.ts; here it is the page that
// asks for it and saves it.

test.describe('as employee', () => {
  test.use({ user: TEST_USERS.employee })

  test("AUD-PAG-001 an employee's account menu has no Business Audit Export", async ({ navbar }) => {
    // Setup — the menu open, its entries rendered.
    await navbar.userMenu.open()
    await navbar.userMenu.profile.waitFor()

    // Assert
    await expect(navbar.userMenu.auditExport).toHaveCount(0)

    // Cleanup — the menu closed again, and gone, before the next test opens it.
    await navbar.userMenu.close()
  })
})

test.describe('as admin', () => {
  test.use({ user: TEST_USERS.admin })

  test("AUD-PAG-002 an admin's account menu offers the Business Audit Export", async ({ navbar }) => {
    // Setup — the menu open, its entries rendered.
    await navbar.userMenu.open()
    await navbar.userMenu.profile.waitFor()

    // Assert
    await expect(navbar.userMenu.auditExport).toBeVisible()

    // Cleanup — the menu closed again, and gone, before the next test opens it.
    await navbar.userMenu.close()
  })

  test('AUD-PAG-003 exporting the period the page starts with downloads a JSON file stating that period', async ({
    downloads,
    auditExportPage,
  }) => {
    // Setup — the page starts on the previous calendar year.
    const period = previousCalendarYear()
    await auditExportPage.open()

    // Act
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const exported = await downloadedDocument(await download.saved())
    expect(exported.statement.from).toBe(period.from)
    expect(exported.statement.to).toBe(period.to)
  })

  test('AUD-PAG-004 exporting downloads a file stating the admin as the one who produced it', async ({
    downloads,
    database,
    auditExportPage,
  }) => {
    // Setup
    const adminId = await database.userId(TEST_USERS.admin)
    await auditExportPage.open()

    // Act
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const exported = await downloadedDocument(await download.saved())
    expect(exported.statement.produced_by?.id).toBe(adminId)
  })

  test('AUD-PAG-005 exporting with the stock group unticked downloads a file stating it as left out', async ({
    downloads,
    auditExportPage,
  }) => {
    // Setup
    await auditExportPage.open()

    // Act
    await auditExportPage.group(STOCK_GROUP).click()
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const exported = await downloadedDocument(await download.saved())
    expect(exported.statement.groups_left_out).toEqual([STOCK_GROUP])
  })

  test('AUD-PAG-007 exporting a period picked in the calendar downloads a file stating that period', async ({
    downloads,
    auditExportPage,
  }) => {
    // Setup — the period's calendar open on the month of the period to pick.
    const period = pickedPeriod()
    await auditExportPage.open()
    await auditExportPage.showPeriodMonthOf(period.from)

    // Act
    await auditExportPage.day(period.from).click()
    await auditExportPage.day(period.to).click()
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const exported = await downloadedDocument(await download.saved())
    expect(exported.statement.from).toBe(period.from)
    expect(exported.statement.to).toBe(period.to)
  })

  test('AUD-PAG-008 exporting as CSV downloads an archive holding the statement and one file per kind of record', async ({
    downloads,
    auditExportPage,
  }) => {
    // Setup
    await auditExportPage.open()

    // Act
    await auditExportPage.format(CSV_FORMAT).click()
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const archive = await downloadedArchive(await download.saved())
    const fileNames = Object.keys(archive)
    expect(new Set(fileNames)).toEqual(new Set(ARCHIVE_FILE_NAMES))
  })
})

test.describe('as admin, a customer created today whose name holds a semicolon and a quote', () => {
  test.use({ user: TEST_USERS.admin, customerSeed: SEPARATOR_AND_QUOTE_CUSTOMER })

  test("AUD-PAG-009 exporting today as CSV keeps the customer's name unchanged in customers.csv", async ({
    downloads,
    auditExportPage,
    customer,
  }) => {
    // Setup — the period's calendar open on today, the day the customer was created.
    const today = todaysPeriod()
    await auditExportPage.open()
    await auditExportPage.showPeriodMonthOf(today.from)

    // Act — today as a one-day period, exported as CSV.
    await auditExportPage.day(today.from).click()
    await auditExportPage.day(today.to).click()
    await auditExportPage.format(CSV_FORMAT).click()
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const archive = await downloadedArchive(await download.saved())
    const exportedCustomer = csvRows(archive['customers.csv']).find(row => row.id === customer.id)
    expect(exportedCustomer?.name).toBe(SEPARATOR_AND_QUOTE_CUSTOMER.name)
  })
})

test.describe('as admin, exporting as PDF', () => {
  test.use({ user: TEST_USERS.admin })

  test('AUD-PAG-010 exporting a picked period as PDF downloads a PDF stating that period', async ({
    downloads,
    auditExportPage,
  }) => {
    // Setup — the period's calendar open on the month of the period to pick.
    const period = pickedPeriod()
    await auditExportPage.open()
    await auditExportPage.showPeriodMonthOf(period.from)

    // Act
    await auditExportPage.day(period.from).click()
    await auditExportPage.day(period.to).click()
    await auditExportPage.format(PDF_FORMAT).click()
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const pdfText = await downloadedPdfText(await download.saved())
    expect(pdfText).toContain(pdfPeriodLine(period))
  })

  test("AUD-PAG-011 exporting today as PDF downloads a PDF naming the order of today's entry", async ({
    downloads,
    auditExportPage,
    order,
  }) => {
    // Setup — the order was created today, which wrote its first entry; the calendar open on today.
    const today = todaysPeriod()
    await auditExportPage.open()
    await auditExportPage.showPeriodMonthOf(today.from)

    // Act — today as a one-day period, exported as PDF.
    await auditExportPage.day(today.from).click()
    await auditExportPage.day(today.to).click()
    await auditExportPage.format(PDF_FORMAT).click()
    const download = await downloads.next()
    await auditExportPage.exportButton.click()

    // Assert
    const pdfText = await downloadedPdfText(await download.saved())
    expect(pdfText).toContain(pdfOrderRecord(order.orderNumber))
  })
})
