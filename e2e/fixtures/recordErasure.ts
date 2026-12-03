import type { RecordErasureRun } from '../support/database'
import type { SentEmailSeed } from './emailMessages'
import { BILLED_STATUS, FINISHED_ORDER, type OrderSeed } from './orders'
import { DEFAULT_RECORD_RETENTION_SETTINGS } from './recordRetention'

/** The period the record erasure judges by in these specs: the setting at its shipped default. */
export const RETENTION_YEARS = DEFAULT_RECORD_RETENTION_SETTINGS.retention_years

/** A record last changed this many years ago is due: its year lies one beyond the period. */
export const DUE_YEARS_AGO = RETENTION_YEARS + 1

/** A record last changed this many years ago is kept: its year is the oldest the period still covers. */
export const KEPT_YEARS_AGO = RETENTION_YEARS

/** When a kept order was created, long before its last change. */
export const LONG_AGO_CREATED_YEARS = RETENTION_YEARS + 5

/**
 * A moment in the calendar year that lies so many years before this one:
 * mid-June, clear of the turn of the year in any time zone. Produced at call
 * time, since the year it names moves with today.
 */
export function yearsAgo(years: number): string {
  return `${new Date().getFullYear() - years}-06-15T12:00:00Z`
}

/** An invoiced order, billed in the year its record became due. Seed only `PRODUCT_DONE` products into it. */
export const BILLED_LONG_AGO_ORDER: OrderSeed = {
  ...FINISHED_ORDER,
  status: BILLED_STATUS,
  billedDaysAgo: DUE_YEARS_AGO * 365,
}

/** The minutes of the time log on an erased order's product. */
export const TIME_LOG_MINUTES = 30

/** A mail about no order — a backup alert to the shop's inbox — as the sender would have recorded it. */
export const ORDERLESS_SENT_EMAIL: SentEmailSeed = {
  template: 'backup-missing',
  recipient: 'e2e-shop@e2e.local',
  subject: 'E2E no new backup',
  body_html: '<p>E2E no new backup</p>',
  body_text: 'E2E no new backup',
}

/** How many records of each kind a run erased. */
export type ErasedCounts = Pick<
  RecordErasureRun,
  'orders' | 'products' | 'files' | 'customers' | 'stock_bookings' | 'emails' | 'history_entries'
>

/** The counts out of a recorded run, without when it ran or the period it used. */
export function erasedCounts(run: RecordErasureRun): ErasedCounts {
  const { orders, products, files, customers, stock_bookings, emails, history_entries } = run
  return { orders, products, files, customers, stock_bookings, emails, history_entries }
}

/** A run that found nothing due. */
export const NOTHING_ERASED: ErasedCounts = {
  orders: 0,
  products: 0,
  files: 0,
  customers: 0,
  stock_bookings: 0,
  emails: 0,
  history_entries: 0,
}

/**
 * A run that erased one billed order with its one product and one file —
 * and with the order's history entries, which the spec counts beforehand.
 */
export const ONE_ORDER_ERASED: Omit<ErasedCounts, 'history_entries'> = {
  ...NOTHING_ERASED,
  orders: 1,
  products: 1,
  files: 1,
}
