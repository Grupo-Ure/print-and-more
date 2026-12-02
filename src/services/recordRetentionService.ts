import { supabase } from '../supabase'
import type { Tables, TablesUpdate } from '../types/supabase'

/** The record retention setting: the one row of `record_retention_settings`. */
export type RecordRetentionSettings = Tables<'record_retention_settings'>

/** The settings a save changes; `id` names the one row and `updated_at` is the database's. */
export type RecordRetentionSettingsPatch = Omit<TablesUpdate<'record_retention_settings'>, 'id' | 'updated_at'>

const RECORD_RETENTION_SETTINGS_COLUMNS = 'id, retention_years, updated_at'

/**
 * Settings → Record retention (`record_retention_settings`). The table holds
 * exactly one row, inserted by its migration; the app reads it and updates
 * columns of it. Updates are admin-only by RLS.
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
}

export const recordRetentionService = new RecordRetentionService()
