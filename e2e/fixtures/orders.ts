/**
 * Fixture chain: `@playwright/test` → database → electron → auth → **orders**.
 * Adds the orders view's page object (`ordersPage`) and the per-test data of
 * that view (`customer`, `order`, `product`, `newCustomer`,
 * `departmentDefault`, `developer`, `customerApprovalSettings`, `backupSettings`,
 * `recordRetentionSettings`, `recordErasure`, `erasureRun`, `backupJob`, `backupJobs`,
 * `backupDispatch`, `backupAlerts`).
 *
 * Fixtures only seed data and reload so the app can see it. They never
 * navigate: getting to the order or product under test is the test's own Setup
 * stage. The one exception is the auth state, handled in fixtures/auth.ts.
 */
import type { Page } from '@playwright/test'
import { addDays, format } from 'date-fns'
import type { DefaultAssigneeStatus, DeliveryChoice, Department, OrderStatus, PaymentMethod } from '../../src/types/database'
import type { Database } from '../../src/types/supabase'
import { test as base } from './auth'
import { NEW_CUSTOMER, TEST_CUSTOMER, type TestCustomer } from './customers'
import { OTHER_PRODUCT } from './products'
import { DEFAULT_CUSTOMER_APPROVAL_SETTINGS, type CustomerApprovalSettingsSeed } from './customerApprovalSettings'
import { DEFAULT_BACKUP_SETTINGS, type BackupSettingsSeed } from './backupSettings'
import {
  DEFAULT_RECORD_RETENTION_SETTINGS,
  ERASING_RUN,
  type ErasureRunSeed,
  type RecordRetentionSettingsSeed,
} from './recordRetention'
import { DELIVERED_BACKUP_JOB, WAITING_BACKUP_JOB, type BackupJobSeed, type TestBackupJob } from './backupJobs'
import { OPEN_BACKUP_DISPATCH, type BackupDispatchSeed, type TestBackupDispatch } from './backupDispatches'
import { EMPTY_PREPRESS_DEFAULT, type DepartmentDefaultSeed } from './departments'
import { APPROVAL_FILE } from './files'
import { IN_STOCK_STAMP_MODEL, OUT_OF_STOCK_STAMP_MODEL } from './stamps'
import { IN_STOCK_TEXTILE_CHAIN } from './textiles'
import { ADMIN_AS_DEVELOPER, type TestUser } from './users'
import type { ProductSeed, RecordErasureRun, TestCustomerRow, TestFile, TestOrder, TestProduct } from '../support/database'
import { NavbarPOM } from '../pom/NavbarPOM'
import { OrdersPOM } from '../pom/OrdersPOM'

type HistoryEvent = Database['public']['Enums']['history_event']

/** The status every order starts in, however it was created. */
export const NEW_ORDER_STATUS: OrderStatus = 'QUOTE'

/** The status "Start processing" moves an order to. */
export const IN_PROGRESS_STATUS: OrderStatus = 'IN_PROGRESS'

/** The status an invoice order reaches once its last product is done — on its own, or by "Mark finished". */
export const FINISHED_STATUS: OrderStatus = 'FINISHED'

/** The terminal status "Mark as invoiced" (invoice) or "Finish & close" (cash) moves an order to. */
export const BILLED_STATUS: OrderStatus = 'BILLED'

/** The history entry the database writes when an order is created. */
export const ORDER_CREATED_HISTORY_EVENT: HistoryEvent = 'ORDER_CREATED'

/** The history entry the database writes for each changed term of an order (deadline, delivery, priority, payment). */
export const SETTINGS_CHANGED_HISTORY_EVENT: HistoryEvent = 'SETTINGS_CHANGED'

/** The history entry the database writes when a quote is taken into processing. */
export const PROCESSING_STARTED_HISTORY_EVENT: HistoryEvent = 'PROCESSING_STARTED'

/** The history entry the database writes when an order is finished — on its own with its last product, or by "Mark finished". */
export const ORDER_FINISHED_HISTORY_EVENT: HistoryEvent = 'ORDER_FINISHED'

/** The history entry the database writes when a finished order is marked as invoiced. */
export const ORDER_BILLED_HISTORY_EVENT: HistoryEvent = 'ORDER_BILLED'

/** The history entry the database writes when a cash order is closed straight from in progress. */
export const ORDER_CLOSED_CASH_HISTORY_EVENT: HistoryEvent = 'ORDER_CLOSED_CASH'

/** The history entry cancelling an order writes, before the entries of what the cancel does to it. */
export const ORDER_CANCELLED_HISTORY_EVENT: HistoryEvent = 'CANCELLED'

/** The history entry the database writes when an order is archived — by hand, or by its cancel. */
export const ORDER_ARCHIVED_HISTORY_EVENT: HistoryEvent = 'ORDER_ARCHIVED'

/**
 * The deadline a new order is created with — one week from today. Produced at
 * call time, never stored, like the two below.
 */
export function defaultOrderDeadline(): string {
  return format(addDays(new Date(), 7), 'yyyy-MM-dd')
}

/**
 * A deadline the picker accepts that differs from the default a new order gets
 * (a week out), so a test can see that a pick changed it.
 */
export function nextOrderDeadline(): string {
  return format(addDays(new Date(), 1), 'yyyy-MM-dd')
}

/** A deadline that has already passed (yesterday). */
export function missedOrderDeadline(): string {
  return format(addDays(new Date(), -1), 'yyyy-MM-dd')
}

/**
 * What the `order` fixture inserts. The deadline is named relative to today
 * rather than as a date because a valid one has to be produced at call time.
 *
 * Every order has a deadline: the database refuses one without. `default` is
 * the one a new order is created with, a week out.
 *
 * A seed must describe a state the app can reach, since nothing in the
 * database enforces the lifecycle:
 * - `QUOTE` and `IN_PROGRESS` have no requirements of their own.
 * - `FINISHED` is only offered once every product is done, so a product seeded
 *   into such an order must be `PRODUCT_DONE`.
 * - `BILLED` is seeded only for what the database does with a billed order
 *   (the proof purge): the app archives the order at that moment, so there is
 *   nothing left to drive on screen. Its `billedDaysAgo` dates the billing;
 *   every other status leaves it null.
 */
export type OrderSeed = {
  status: OrderStatus
  delivery: DeliveryChoice | null
  paymentMethod: PaymentMethod
  deadline: 'default' | 'tomorrow' | 'yesterday'
  billedDaysAgo: number | null
}

/** A fresh quote as the app creates it, its deadline a week out and nothing else set — the default. */
export const QUOTE_ORDER: OrderSeed = {
  status: NEW_ORDER_STATUS,
  delivery: null,
  paymentMethod: 'INVOICE',
  deadline: 'default',
  billedDaysAgo: null,
}

/** A quote with deadline and delivery set: a product in it is complete the moment processing starts. */
export const COMPLETE_QUOTE_ORDER: OrderSeed = { ...QUOTE_ORDER, delivery: 'PICKUP', deadline: 'tomorrow' }

/** An accepted order with deadline and delivery set: a product in it inherits the deadline and is complete at once. */
export const IN_PROGRESS_ORDER: OrderSeed = { ...QUOTE_ORDER, status: IN_PROGRESS_STATUS, delivery: 'PICKUP', deadline: 'tomorrow' }

/** An accepted order whose deadline has passed: a past deadline does not block a product in it from entering pre-press. */
export const IN_PROGRESS_ORDER_PAST_DEADLINE: OrderSeed = { ...IN_PROGRESS_ORDER, deadline: 'yesterday' }

const DEADLINE_BY_NAME: Record<OrderSeed['deadline'], () => string> = {
  default: defaultOrderDeadline,
  tomorrow: nextOrderDeadline,
  yesterday: missedOrderDeadline,
}

/** An accepted order paid in cash: it skips FINISHED and closes in one step. */
export const IN_PROGRESS_CASH_ORDER: OrderSeed = { ...IN_PROGRESS_ORDER, paymentMethod: 'CASH' }

/** A finished invoice order, awaiting "Mark as invoiced". Seed only `PRODUCT_DONE` products into it. */
export const FINISHED_ORDER: OrderSeed = { ...IN_PROGRESS_ORDER, status: FINISHED_STATUS }

/** An invoiced order whose approval proofs the retention no longer covers: billed a day longer ago than it lasts. */
export const BILLED_PAST_RETENTION_ORDER: OrderSeed = {
  ...FINISHED_ORDER,
  status: BILLED_STATUS,
  billedDaysAgo: DEFAULT_CUSTOMER_APPROVAL_SETTINGS.retention_days + 1,
}

/** An invoiced order still inside the retention: billed a day before it runs out. */
export const BILLED_WITHIN_RETENTION_ORDER: OrderSeed = {
  ...BILLED_PAST_RETENTION_ORDER,
  billedDaysAgo: DEFAULT_CUSTOMER_APPROVAL_SETTINGS.retention_days - 1,
}

/** The slot the `departmentDefault` fixture owns, and who it holds (`null` while empty). */
export type TestDepartmentDefault = {
  department: Department
  status: DefaultAssigneeStatus
  userId: string | null
}

/** The record erasure as a spec runs it: one call is one run, returned as recorded. */
export type RecordErasure = {
  run: () => Promise<RecordErasureRun>
}

/** A run of the erasure the `erasureRun` fixture recorded: its id and when it ran. */
export type TestErasureRun = {
  id: string
  ranAt: string
}

/** The moment an `ErasureRunSeed` names, produced at call time. */
function erasureRunTime(ranAt: ErasureRunSeed['ranAt']): string {
  // 02:00 in the shop's time zone on 1 January is 01:00 UTC.
  return ranAt === 'firstOfJanuary' ? `${new Date().getFullYear()}-01-01T01:00:00Z` : new Date().toISOString()
}

type OrdersViewFixtures = {
  /**
   * The catalog rows the product seeds reference (two stamp models, one
   * textile brand → model → variant). Automatic: before every test the
   * rows are inserted, or reset to their seed if already there — so stock a
   * previous test deducted is back to its seed value — and after the test
   * they are removed with the movements booked against them.
   */
  catalog: void
  /** The orders view — the app's main screen, with every dialog it can open. */
  ordersPage: OrdersPOM
  /** What `customer` inserts; override per describe block with `test.use({ customerSeed })`. */
  customerSeed: TestCustomer
  /** What `order` inserts; override per describe block with `test.use({ orderSeed })`. */
  orderSeed: OrderSeed
  /** What `product` inserts; override per describe block with `test.use({ productSeed })`. */
  productSeed: ProductSeed
  /**
   * What `products` inserts, one product per entry. Override per describe block
   * as `test.use({ productSeeds: [SEEDS, { scope: 'test' }] })`: Playwright
   * reads any array whose second element is an object as a `[value, options]`
   * tuple, so a bare array of seeds would be taken apart.
   */
  productSeeds: readonly ProductSeed[]
  /**
   * A customer that exists only for this test: inserted before it through
   * the runner's database connection, deleted after it — together with any
   * order the test created for it — even when the test fails.
   */
  customer: TestCustomerRow
  /** A fresh order for `customer` in the state `orderSeed` describes, created before the test and deleted after it. */
  order: TestOrder
  /** A fresh product in `order` as `productSeed` describes it, with its spec. Removed with the order. */
  product: TestProduct
  /**
   * Several fresh products in `order`, one per `productSeeds` entry in that
   * order — for what the app does to every product of an order at once.
   * Independent of `product`. Removed with the order.
   */
  products: TestProduct[]
  /** A file linked to `order`, for the customer approval. Removed with the order. */
  orderFile: TestFile
  /**
   * The data for a customer the test creates itself, through the app.
   * Whatever was saved under that email — the customer and its orders — is
   * removed afterwards, and beforehand in case an aborted run left it behind.
   */
  newCustomer: TestCustomer
  /** What `departmentDefault` seeds; override per describe block with `test.use({ departmentDefaultSeed })`. */
  departmentDefaultSeed: DepartmentDefaultSeed
  /**
   * One department's default assignee for one stage, as `departmentDefaultSeed`
   * describes it: filled before the test when the seed names a user, and
   * emptied after it either way — so a default a test picked in the app does
   * not leak into the next one.
   */
  departmentDefault: TestDepartmentDefault
  /** Which login `developer` flags; override per describe block with `test.use({ developerSeed })`. */
  developerSeed: TestUser
  /** The id of the login `developerSeed` names, flagged as a developer account before the test and unflagged after it. */
  developer: string
  /** What `customerApprovalSettings` writes; override per describe block with `test.use({ customerApprovalSettingsSeed })`. */
  customerApprovalSettingsSeed: CustomerApprovalSettingsSeed
  /**
   * The customer approval's settings, as `customerApprovalSettingsSeed`
   * describes them, written onto the one row before the test; the defaults
   * are written back after it — so neither the seed nor a value a test
   * changed in the app reaches the next one.
   */
  customerApprovalSettings: CustomerApprovalSettingsSeed
  /** What `backupSettings` writes; override per describe block with `test.use({ backupSettingsSeed })`. */
  backupSettingsSeed: BackupSettingsSeed
  /**
   * The backup runtime's settings, as `backupSettingsSeed` describes them,
   * written onto the one row before the test; the defaults are written back
   * after it — so neither the seed nor a value a test changed in the app
   * reaches the next one.
   */
  backupSettings: BackupSettingsSeed
  /**
   * The record retention setting at its default, written onto the one row
   * before the test and again after it — so a period a test changed in the
   * app does not reach the next one.
   */
  recordRetentionSettings: RecordRetentionSettingsSeed
  /**
   * The record erasure, run on demand through the runner's connection the
   * way the cron job runs it. Every run a test records is deleted after it.
   */
  recordErasure: RecordErasure
  /** What `erasureRun` records; override per describe block with `test.use({ erasureRunSeed })`. */
  erasureRunSeed: ErasureRunSeed
  /**
   * A run of the erasure, as `erasureRunSeed` describes it, recorded before
   * the test and deleted after it. The app is reloaded so the Settings page
   * reads it.
   */
  erasureRun: TestErasureRun
  /** What `backupJob` inserts; override per describe block with `test.use({ backupJobSeed })`. */
  backupJobSeed: BackupJobSeed
  /** One backup job, as `backupJobSeed` describes it, inserted before the test and removed after it. */
  backupJob: TestBackupJob
  /**
   * What `backupJobs` inserts, one job per entry, the job the test is about
   * first. Override per describe block as
   * `test.use({ backupJobSeeds: [SEEDS, { scope: 'test' }] })`, as with
   * `productSeeds`.
   */
  backupJobSeeds: readonly BackupJobSeed[]
  /**
   * Several backup jobs, one per `backupJobSeeds` entry in that order — for
   * what the database decides by comparing jobs, as the retention rule does.
   * Inserted before the test, removed after it. Independent of `backupJob`.
   */
  backupJobs: TestBackupJob[]
  /** What `backupDispatch` inserts; override per describe block with `test.use({ backupDispatchSeed })`. */
  backupDispatchSeed: BackupDispatchSeed
  /**
   * One start of the backup workflow, as `backupDispatchSeed` describes it —
   * with a backup job of its own when its run recorded one. Inserted before
   * the test; removed after it, with every job a spec recorded for it.
   */
  backupDispatch: TestBackupDispatch
  /**
   * No overdue-backup mail on record, before the test and after it: every
   * alert the upkeep queued is removed with its message and its mail record,
   * so the once-a-day rule starts afresh.
   */
  backupAlerts: void
}

// No `expect` in here: fixtures synchronise with `waitFor()`. A timeout then
// reads as a setup failure, not as a test assertion.

/**
 * The app only refetches on its own writes, so a row inserted behind its back
 * needs a reload to show up (in the order list, in the customer search). The
 * session lives in web storage and survives it; wait until the navbar is back.
 */
export async function reloadApp(page: Page, navbar: NavbarPOM): Promise<void> {
  await page.reload()
  await navbar.userMenu.trigger.waitFor()
}

export const test = base.extend<OrdersViewFixtures>({
  catalog: [
    async ({ database }, use) => {
      await database.upsertStampModel(OUT_OF_STOCK_STAMP_MODEL)
      await database.upsertStampModel(IN_STOCK_STAMP_MODEL)
      await database.upsertTextileChain(IN_STOCK_TEXTILE_CHAIN)

      await use()

      await database.removeTextileChain(IN_STOCK_TEXTILE_CHAIN)
      await database.removeStampModel(IN_STOCK_STAMP_MODEL.id)
      await database.removeStampModel(OUT_OF_STOCK_STAMP_MODEL.id)
    },
    // `auto`: runs for every test without being named, so a product seed
    // always finds its catalog row, at its seed stock.
    { auto: true },
  ],

  ordersPage: async ({ page }, use) => {
    await use(new OrdersPOM(page))
  },

  customerSeed: [TEST_CUSTOMER, { option: true }],
  orderSeed: [QUOTE_ORDER, { option: true }],
  productSeed: [OTHER_PRODUCT, { option: true }],
  productSeeds: [[], { option: true }],
  departmentDefaultSeed: [EMPTY_PREPRESS_DEFAULT, { option: true }],
  developerSeed: [ADMIN_AS_DEVELOPER, { option: true }],
  customerApprovalSettingsSeed: [DEFAULT_CUSTOMER_APPROVAL_SETTINGS, { option: true }],
  backupSettingsSeed: [DEFAULT_BACKUP_SETTINGS, { option: true }],
  erasureRunSeed: [ERASING_RUN, { option: true }],
  backupJobSeed: [WAITING_BACKUP_JOB, { option: true }],
  backupJobSeeds: [[], { option: true }],
  backupDispatchSeed: [OPEN_BACKUP_DISPATCH, { option: true }],

  customer: async ({ page, navbar, database, customerSeed }, use) => {
    const customer = await database.createCustomer(customerSeed)
    await reloadApp(page, navbar)

    await use(customer)
    await database.removeCustomer(customer.id)
  },

  order: async ({ page, navbar, database, customer, orderSeed }, use) => {
    const order = await database.createOrder(customer.id, {
      status: orderSeed.status,
      delivery: orderSeed.delivery,
      payment_method: orderSeed.paymentMethod,
      deadline: DEADLINE_BY_NAME[orderSeed.deadline](),
      billed_at: orderSeed.billedDaysAgo === null ? null : addDays(new Date(), -orderSeed.billedDaysAgo).toISOString(),
    })
    await reloadApp(page, navbar)

    await use(order)
    await database.removeOrder(order.id)
  },

  product: async ({ page, navbar, database, order, productSeed }, use) => {
    const created = await database.createProduct(order.id, productSeed)
    await reloadApp(page, navbar)

    await use(created)
  },

  products: async ({ page, navbar, database, order, productSeeds }, use) => {
    const created: TestProduct[] = []
    for (const seed of productSeeds) {
      created.push(await database.createProduct(order.id, seed))
    }
    await reloadApp(page, navbar)

    await use(created)
  },

  orderFile: async ({ page, navbar, database, order }, use) => {
    const file = await database.createFile(order.id, APPROVAL_FILE)
    await reloadApp(page, navbar)

    await use(file)
  },

  newCustomer: async ({ database }, use) => {
    await database.removeCustomersByEmail(NEW_CUSTOMER.email)

    await use(NEW_CUSTOMER)
    await database.removeCustomersByEmail(NEW_CUSTOMER.email)
  },

  departmentDefault: async ({ page, navbar, database, departmentDefaultSeed }, use) => {
    const { department, status, user } = departmentDefaultSeed
    const userId = user ? await database.setDepartmentDefault(department, status, user) : null
    // Reload even for an empty slot: the previous test may have left the
    // settings page's list of defaults in the app's cache.
    await reloadApp(page, navbar)

    await use({ department, status, userId })
    await database.removeDepartmentDefault(department, status)
  },

  developer: async ({ page, navbar, database, developerSeed }, use) => {
    const userId = await database.setDeveloper(developerSeed, true)
    // The app caches the user list; reload so the pickers see the flag.
    await reloadApp(page, navbar)

    await use(userId)
    await database.setDeveloper(developerSeed, false)
  },

  customerApprovalSettings: async ({ page, navbar, database, customerApprovalSettingsSeed }, use) => {
    await database.updateCustomerApprovalSettings(customerApprovalSettingsSeed)
    // The app caches the settings; reload so the Settings page shows the seed.
    await reloadApp(page, navbar)

    await use(customerApprovalSettingsSeed)
    await database.updateCustomerApprovalSettings(DEFAULT_CUSTOMER_APPROVAL_SETTINGS)
  },

  backupSettings: async ({ page, navbar, database, backupSettingsSeed }, use) => {
    await database.updateBackupSettings(backupSettingsSeed)
    // The app caches the settings; reload so the Settings page shows the seed.
    await reloadApp(page, navbar)

    await use(backupSettingsSeed)
    await database.updateBackupSettings(DEFAULT_BACKUP_SETTINGS)
  },

  erasureRun: async ({ page, navbar, database, erasureRunSeed }, use) => {
    const { ranAt: when, ...counts } = erasureRunSeed
    const ranAt = erasureRunTime(when)
    const id = await database.createErasureRun(counts, ranAt)
    await reloadApp(page, navbar)

    await use({ id, ranAt })
    await database.removeErasureRuns([id])
  },

  recordErasure: async ({ database }, use) => {
    const runIds: string[] = []

    await use({
      run: async () => {
        const run = await database.eraseExpiredRecords()
        runIds.push(run.id)
        return run
      },
    })
    await database.removeErasureRuns(runIds)
  },

  recordRetentionSettings: async ({ page, navbar, database }, use) => {
    await database.updateRecordRetentionSettings(DEFAULT_RECORD_RETENTION_SETTINGS)
    // The app caches the setting; reload so the Settings page shows the default.
    await reloadApp(page, navbar)

    await use(DEFAULT_RECORD_RETENTION_SETTINGS)
    await database.updateRecordRetentionSettings(DEFAULT_RECORD_RETENTION_SETTINGS)
  },

  backupJob: async ({ database, backupJobSeed }, use) => {
    // No reload: the specs that use it drive the database functions, not the screen.
    const job = await database.createBackupJob(backupJobSeed)

    await use(job)
    await database.removeBackupJob(job)
  },

  backupJobs: async ({ database, backupJobSeeds }, use) => {
    // One after the other, so each is inserted in the order the seeds name.
    const created: TestBackupJob[] = []
    for (const seed of backupJobSeeds) {
      created.push(await database.createBackupJob(seed))
    }

    await use(created)
    await Promise.all(created.map(job => database.removeBackupJob(job)))
  },

  backupDispatch: async ({ database, backupDispatchSeed }, use) => {
    // A recorded start's backup is a delivered job of its own, linked onto it.
    const job = backupDispatchSeed.recorded ? await database.createBackupJob(DELIVERED_BACKUP_JOB) : null
    const dispatch = await database.createBackupDispatch(backupDispatchSeed, job?.id ?? null)

    await use(dispatch)
    await database.removeBackupDispatch(dispatch)
    if (job) await database.removeBackupJob(job)
  },

  backupAlerts: async ({ database }, use) => {
    await database.removeBackupAlerts()

    await use()
    await database.removeBackupAlerts()
  },
})

export { expect } from '@playwright/test'
