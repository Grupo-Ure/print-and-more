import type { Database } from '../../src/types/supabase'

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
