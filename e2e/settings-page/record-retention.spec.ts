import { expect, reloadApp, test } from '../fixtures/orders'
import { EDITED_RETENTION_YEARS, TOO_SHORT_RETENTION_YEARS } from '../fixtures/recordRetention'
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
