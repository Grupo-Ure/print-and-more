import { supabase } from '../supabase'
import type { Tables, TablesUpdate } from '../types/supabase'

/** The record retention setting: the one row of `record_retention_settings`. */
export type RecordRetentionSettings = Tables<'record_retention_settings'>

/** The settings a save changes; `id` names the one row and `updated_at` is the database's. */
export type RecordRetentionSettingsPatch = Omit<TablesUpdate<'record_retention_settings'>, 'id' | 'updated_at'>

const RECORD_RETENTION_SETTINGS_COLUMNS = 'id, retention_years, updated_at'

/** One run of the record erasure: when it ran, the period it used and how many records of each kind it erased. */
export type RecordErasureRun = Tables<'record_erasure_runs'>

/** How many records of each kind the next run would erase, were it to run now. */
export type RecordsDue = {
  orders: number
  customers: number
  stockBookings: number
  emails: number
}

const RECORD_ERASURE_RUN_COLUMNS =
  'id, ran_at, retention_years, cutoff_year, orders, products, files, customers, stock_bookings, emails, history_entries, held_back_orders'

/** A run erased something when any of its counts is above zero. */
const ERASED_SOMETHING =
  'orders.gt.0,products.gt.0,files.gt.0,customers.gt.0,stock_bookings.gt.0,emails.gt.0,history_entries.gt.0'

/** How many of the runs that erased something Settings → Record retention lists; records only become due once a year. */
export const ERASING_RUNS_LIMIT = 50

/**
 * Settings → Record retention: the period (`record_retention_settings`) and
 * what the erasure did and would do with it (`record_erasure_runs`,
 * `list_records_due_for_erasure`). The settings table holds exactly one row,
 * inserted by its migration; the app reads it and updates columns of it.
 * Updates are admin-only by RLS; the runs are read by admins and written by
 * the erasure alone.
 */
class RecordRetentionService {
  async get(): Promise<RecordRetentionSettings> {
    const { data, error } = await supabase
      .from('record_retention_settings')
      .select(RECORD_RETENTION_SETTINGS_COLUMNS)
      .single()
    if (error) throw error
    return data
  }

  /** Returns the row as stored; fails when RLS let nothing through rather than updating no row silently. */
  async update(patch: RecordRetentionSettingsPatch): Promise<RecordRetentionSettings> {
    const { data, error } = await supabase
      .from('record_retention_settings')
      .update(patch)
      .eq('id', true)
      .select(RECORD_RETENTION_SETTINGS_COLUMNS)
      .single()
    if (error) throw error
    return data
  }

  /**
   * The runs that erased something, newest first. The erasure runs every
   * night and almost always finds nothing; those runs are left out here and
   * show only as the time of the last run.
   */
  async listErasingRuns(): Promise<RecordErasureRun[]> {
    const { data, error } = await supabase
      .from('record_erasure_runs')
      .select(RECORD_ERASURE_RUN_COLUMNS)
      .or(ERASED_SOMETHING)
      .order('ran_at', { ascending: false })
      .limit(ERASING_RUNS_LIMIT)
    if (error) throw error
    return data
  }

  /** The newest run, whatever it erased; null before the erasure has ever run. */
  async getLastRun(): Promise<RecordErasureRun | null> {
    const { data, error } = await supabase
      .from('record_erasure_runs')
      .select(RECORD_ERASURE_RUN_COLUMNS)
      .order('ran_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) throw error
    return data
  }

  /** What the next run would erase, judged now by `list_records_due_for_erasure` (admins only). */
  async countRecordsDue(): Promise<RecordsDue> {
    const { data, error } = await supabase.rpc('list_records_due_for_erasure')
    if (error) throw error
    const countOf = (...kinds: string[]) => data.filter(record => kinds.includes(record.kind)).length
    return {
      orders: countOf('order'),
      customers: countOf('customer'),
      stockBookings: countOf('stock_booking'),
      emails: countOf('sent_email', 'failed_email'),
    }
  }
}

export const recordRetentionService = new RecordRetentionService()
