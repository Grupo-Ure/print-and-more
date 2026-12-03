/**
 * Fixture chain: `@playwright/test` → database → electron → auth → orders →
 * **emails**. Adds the runner's handles on the two functions (`sendEmail`,
 * `emailWebhook`), a message queued for the test's order (`queuedEmail`), a
 * sent record for it (`sentEmail`), a sent record about no order dated long
 * ago (`orderlessSentEmail`), and a template's row in Settings → Emails
 * (`emailSetting`). It sits above `orders` because a message is about an
 * order, and `sent_emails` references one.
 *
 * The fixture queues and records; it never drains and never reports.
 * Draining and reporting are what the specs are about, so they are written
 * inline in their Act stage.
 */
import { test as base, reloadApp } from './orders'
import {
  IMMEDIATE_TEST_MESSAGE,
  IMMEDIATE_TEST_MESSAGE_SETTING,
  SENT_TEST_MESSAGE,
  type EmailSettingSeed,
  type QueuedEmailSeed,
  type SentEmailSeed,
} from './emailMessages'
import { DUE_YEARS_AGO, ORDERLESS_SENT_EMAIL, yearsAgo } from './recordErasure'
import { SendEmailFunction } from '../support/sendEmail'
import { EmailWebhookFunction } from '../support/emailWebhook'
import type { TestSentEmail } from '../support/database'

/** What a spec gets to know about the message the fixture queued for it. */
export type QueuedEmail = {
  msgId: number
  orderId: string
}

/** What a spec gets to know about the message the fixture queued with no order. */
export type QueuedSystemEmail = {
  msgId: number
}

type EmailFixtures = {
  /** The `send-email` edge function, called the way the cron calls it. */
  sendEmail: SendEmailFunction
  /** The `email-webhook` edge function, called the way the email provider calls it. */
  emailWebhook: EmailWebhookFunction
  /** What `sentEmail` records; override per describe block with `test.use({ sentEmailSeed })`. */
  sentEmailSeed: SentEmailSeed
  /**
   * A sent record for `order`, as the sender would have written it after the
   * provider accepted the mail, with a provider id of its own for a delivery
   * report to name. Removed with the order.
   */
  sentEmail: TestSentEmail
  /** What `queuedEmail` queues; override per describe block with `test.use({ queuedEmailSeed })`. */
  queuedEmailSeed: QueuedEmailSeed
  /**
   * A message queued for `order` through `queue_email`, as a trigger would
   * queue it. Afterwards everything still on the queue for the order is
   * archived — this message and any repeat the sender queued after it — so a
   * message a test left waiting cannot be claimed by the next test's drain.
   */
  queuedEmail: QueuedEmail
  /**
   * A message from `queuedEmailSeed` queued through `queue_email` with no
   * order — a mail about the system, as the backup upkeep queues one. Nothing
   * removes its record with an order, so afterwards the message is taken off
   * the queue and its sent or failed record deleted.
   */
  queuedSystemEmail: QueuedSystemEmail
  /**
   * The id of a sent record of a mail about no order — a backup alert —
   * dated into the year the record erasure counts as due. Nothing removes it
   * with an order, so afterwards it is deleted if the erasure left it.
   */
  orderlessSentEmail: string
  /** What `emailSetting` writes; override per describe block with `test.use({ emailSettingSeed })`. */
  emailSettingSeed: EmailSettingSeed
  /**
   * The template's row in Settings → Emails, written over with what
   * `emailSettingSeed` describes before the test and put back as it was after
   * it — so a delay, a switch or a wording a test changed does not reach the
   * next one. The row itself comes from the migration that adds the mail; a
   * template without one is never sent. The app is reloaded so the Settings
   * page shows the row.
   */
  emailSetting: EmailSettingSeed
}

export const test = base.extend<EmailFixtures>({
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures declare dependencies by destructuring
  sendEmail: async ({}, use) => {
    await use(new SendEmailFunction())
  },

  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures declare dependencies by destructuring
  emailWebhook: async ({}, use) => {
    await use(new EmailWebhookFunction())
  },

  sentEmailSeed: [SENT_TEST_MESSAGE, { option: true }],

  sentEmail: async ({ database, order, sentEmailSeed }, use) => {
    await use(await database.createSentEmail(order.id, sentEmailSeed))
  },

  queuedEmailSeed: [IMMEDIATE_TEST_MESSAGE, { option: true }],

  queuedEmail: async ({ database, order, queuedEmailSeed }, use) => {
    const msgId = await database.queueEmail(order.id, queuedEmailSeed)

    await use({ msgId, orderId: order.id })
    await database.archiveQueuedEmails(order.id)
  },

  queuedSystemEmail: async ({ database, queuedEmailSeed }, use) => {
    const msgId = await database.queueEmail(null, queuedEmailSeed)

    await use({ msgId })
    await database.archiveEmail(msgId)
    await database.removeEmailRecords(msgId)
  },

  orderlessSentEmail: async ({ database }, use) => {
    const sentEmailId = await database.createOrderlessSentEmail(ORDERLESS_SENT_EMAIL, yearsAgo(DUE_YEARS_AGO))

    await use(sentEmailId)
    await database.removeSentEmail(sentEmailId)
  },

  emailSettingSeed: [IMMEDIATE_TEST_MESSAGE_SETTING, { option: true }],

  emailSetting: async ({ page, navbar, database, emailSettingSeed }, use) => {
    const { template, ...patch } = emailSettingSeed
    const stored = await database.emailSetting(template)
    await database.updateEmailSetting(template, patch)
    await reloadApp(page, navbar)

    await use(emailSettingSeed)
    await database.restoreEmailSetting(stored)
  },
})

export { expect } from '@playwright/test'
