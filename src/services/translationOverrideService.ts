import { supabase } from '../supabase'
import type { Tables } from '../types/supabase'

/** The German wording an admin set for one text: a row of `translation_overrides`. */
export type TranslationOverride = Tables<'translation_overrides'>

const TRANSLATION_OVERRIDE_COLUMNS = 'key, german, updated_by, updated_at'

/**
 * Settings → Translations: the German wordings the shop set, by the key of
 * their text (`translation_overrides`). Every employee reads them — the app
 * lays them over its German at sign-in; admins write them (RLS). Putting a
 * text back to the wording the app ships with deletes its row.
 */
class TranslationOverrideService {
  async list(): Promise<TranslationOverride[]> {
    const { data, error } = await supabase.from('translation_overrides').select(TRANSLATION_OVERRIDE_COLUMNS)
    if (error) throw error
    return data
  }

  /** Sets the German of the key, whether or not it had one; returns the row as stored. */
  async save(key: string, german: string): Promise<TranslationOverride> {
    const { data, error } = await supabase
      .from('translation_overrides')
      .upsert({ key, german })
      .select(TRANSLATION_OVERRIDE_COLUMNS)
      .single()
    if (error) throw error
    return data
  }

  /** Puts the key back to the shipped wording; fails when RLS let nothing through rather than removing no row silently. */
  async remove(key: string): Promise<void> {
    const { error } = await supabase.from('translation_overrides').delete().eq('key', key).select('key').single()
    if (error) throw error
  }
}

export const translationOverrideService = new TranslationOverrideService()
