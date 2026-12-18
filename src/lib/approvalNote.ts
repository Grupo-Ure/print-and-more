import type { TFunction } from 'i18next'
import { CONTACT_ME_NOTE } from '../../supabase/functions/customer-approval/contract.ts'

/**
 * A round's note as the app shows it. What the customer's page stores when
 * *Please contact me* is clicked is a marker, not a sentence anyone typed:
 * it reads in the reader's language, and whatever the customer wrote after
 * it stays as written.
 */
export function approvalNoteText(t: TFunction, note: string): string {
  if (!note.startsWith(CONTACT_ME_NOTE)) return note
  return t('shared.approvalNote.contactMe') + note.slice(CONTACT_ME_NOTE.length)
}
