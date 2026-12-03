import { expect, reloadApp, test } from '../fixtures/orders'
import { DUE_YEARS_AGO, yearsAgo } from '../fixtures/recordErasure'
import {
  EDITED_RETENTION_YEARS,
  ERASING_RUN_COUNTS,
  NOTHING_ERASED_RUN,
  ONE_ORDER_DUE,
  TOO_SHORT_RETENTION_YEARS,
} from '../fixtures/recordRetention'
import { CHECK_VIOLATION } from '../fixtures/recordProtection'
import { TEST_USERS } from '../fixtures/users'

// Only admins reach the Settings page. The `recordRetentionSettings` fixture
// writes the period at its default and writes it back afterwards.
test.use({ user: TEST_USERS.admin })

test('SET-RET-001 opening Settings lists the record retention section', async ({ settingsPage }) => {
  // Act — open the Settings page.
  await settingsPage.open()

  // Assert — the section's link is in the list.
  await expect(settingsPage.sectionLink('records')).toBeVisible()
})

test('SET-RET-002 changing the record retention period shows the new value again after reopening Settings', async ({ settingsPage, page, navbar, recordRetentionSettings }) => {
  // Setup — the Record retention section open, the field holding the seeded period.
  await settingsPage.openSection('records')
  const { records } = settingsPage
  const retention = records.retentionYears
  await records.stored(recordRetentionSettings.retention_years).waitFor()

  // Act — type the period, leave the field, confirm the change, wait for it to be stored, then reload the app and reopen the section.
  await retention.fill(String(EDITED_RETENTION_YEARS))
  await retention.press('Enter')
  await records.confirmDialog.confirm.click()
  await records.stored(EDITED_RETENTION_YEARS).waitFor()
  await reloadApp(page, navbar)
  await settingsPage.openSection('records')

  // Assert — the field shows the stored period, read afresh from the database.
  await expect(retention).toHaveAttribute('data-value', String(EDITED_RETENTION_YEARS))
})

test('SET-RET-004 setting a period below six years is refused', async ({ database, recordRetentionSettings }) => {
  // Setup — a connection that writes as the admin, who may change the period.
  const asAdmin = await database.asUser(TEST_USERS.admin)

  // Act
  const { error } = await asAdmin
    .from('record_retention_settings')
    .update({ retention_years: TOO_SHORT_RETENTION_YEARS })
    .eq('id', true)

  // Assert — refused by the period's check, and the period as seeded.
  expect(error?.code).toBe(CHECK_VIOLATION)
  expect(await database.recordRetentionYears()).toBe(recordRetentionSettings.retention_years)
})

// ── The erasure's runs ────────────────────────────────────────────────────

test.describe('a run that erased records', () => {
  test('SET-RET-005 opening the section lists the run with its time and counts', async ({ settingsPage, erasureRun }) => {
    // Setup — the `erasureRun` fixture recorded the run; its time as a number to compare.
    const { records } = settingsPage
    const ranAt = Date.parse(erasureRun.ranAt)

    // Act
    await settingsPage.openSection('records')

    // Assert — the run's row carries what it erased and when it ran.
    await expect.poll(() => records.runCounts(erasureRun.id)).toEqual(ERASING_RUN_COUNTS)
    await expect.poll(() => records.runRanAt(erasureRun.id)).toBe(ranAt)
  })
})

test.describe('a run that erased nothing, just now', () => {
  test.use({ erasureRunSeed: NOTHING_ERASED_RUN })

  test('SET-RET-006 the list leaves out a run that erased nothing', async ({ settingsPage, erasureRun }) => {
    // Setup — the section open and its list of runs loaded.
    await settingsPage.openSection('records')
    const { records } = settingsPage
    await records.waitForRuns()

    // Assert
    await expect(records.run(erasureRun.id)).toHaveCount(0)
  })

  test("SET-RET-007 opening the section shows the run's time as the last run", async ({ settingsPage, erasureRun }) => {
    // Setup — the run's time as a number to compare.
    const { records } = settingsPage
    const ranAt = Date.parse(erasureRun.ranAt)

    // Act
    await settingsPage.openSection('records')

    // Assert
    await expect.poll(() => records.lastRunAt()).toBe(ranAt)
  })
})

test.describe('order last changed eleven years ago', () => {
  test('SET-RET-008 opening the section counts the order under the next run', async ({
    settingsPage,
    database,
    recordRetentionSettings: _period,
    order,
  }) => {
    // Setup — the order and its entries dated back into a year the period no longer covers.
    await database.backdateOrderRecord(order.id, yearsAgo(DUE_YEARS_AGO))
    const { records } = settingsPage

    // Act
    await settingsPage.openSection('records')

    // Assert
    await expect.poll(() => records.recordsDue()).toEqual(ONE_ORDER_DUE)
  })
})
