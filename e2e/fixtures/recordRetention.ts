import type { Database } from '../../src/types/supabase'
import type { ErasureRunCounts } from '../support/database'

type RecordRetentionSettingsRow = Database['public']['Tables']['record_retention_settings']['Row']

/** The record retention setting, as the `recordRetentionSettings` fixture writes it before the test and again after it. */
export type RecordRetentionSettingsSeed = Omit<RecordRetentionSettingsRow, 'id' | 'updated_at'>

/** The period at the default its column ships with. */
export const DEFAULT_RECORD_RETENTION_SETTINGS: RecordRetentionSettingsSeed = {
  retention_years: 10,
}

/** The period a test types in place of the default. */
export const EDITED_RETENTION_YEARS = 8

/** A period one year below the shortest the database accepts. */
export const TOO_SHORT_RETENTION_YEARS = 5

// ── The erasure's runs, as the section lists them ─────────────────────────

/** A run that found nothing due. */
export const NOTHING_ERASED: ErasureRunCounts = {
  orders: 0,
  products: 0,
  files: 0,
  customers: 0,
  stock_bookings: 0,
  emails: 0,
  history_entries: 0,
}

/**
 * What the `erasureRun` fixture records as a run of the erasure. `ranAt` names
 * when relative to today: on the first of January of this year, at 02:00 in
 * the shop's time zone — the night records become due — or just now.
 */
export type ErasureRunSeed = ErasureRunCounts & {
  ranAt: 'firstOfJanuary' | 'now'
}

/** What `ERASING_RUN` erased: records of every kind. */
export const ERASING_RUN_COUNTS: ErasureRunCounts = {
  orders: 3,
  products: 7,
  files: 2,
  customers: 1,
  stock_bookings: 4,
  emails: 2,
  history_entries: 41,
}

/** A run that erased records of every kind, on the night they became due. */
export const ERASING_RUN: ErasureRunSeed = { ranAt: 'firstOfJanuary', ...ERASING_RUN_COUNTS }

/** A run that found nothing due, just now — as almost every night's run does. */
export const NOTHING_ERASED_RUN: ErasureRunSeed = { ranAt: 'now', ...NOTHING_ERASED }

/** What the section counts for the next run with one order due and nothing else. */
export const ONE_ORDER_DUE = {
  orders: 1,
  customers: 0,
  stockBookings: 0,
  emails: 0,
}
