import type { TFunction } from 'i18next'
import { en } from '../i18n/locales/en'

/**
 * What the app says when the desktop shell could not do something.
 *
 * The main process answers a failed call with a code and the values its
 * sentence needs (`NativeFailure`); it words nothing. The sentence comes
 * from the catalog here, so it is in the user's language.
 */

/** A failure of the shell, or the one the renderer states itself when a delivery fails for a reason it cannot name. */
export type DesktopFailure = {
  code: NativeFailureCode | 'DELIVERY_FAILED'
  params?: Record<string, string | number>
}

/** Every code has its sentence: a new code without one does not compile. */
const SENTENCES: Record<DesktopFailure['code'], string> = en.desktop.failure

/** The sentence of a failure. A code this version does not know gets the general one. */
export function desktopFailureMessage(t: TFunction, failure: { code: string; params?: Record<string, string | number> }): string {
  if (!Object.hasOwn(SENTENCES, failure.code)) return t('desktop.failed')
  // The key is put together from a code, so its type cannot name it; the line above checks it.
  return (t as (key: string, values: Record<string, string | number>) => string)(
    `desktop.failure.${failure.code}`,
    failure.params ?? {},
  )
}

/**
 * A failed delivery as `backup_jobs.last_error` keeps it: the code and its
 * values, so that everyone who opens the list reads it in their own language.
 */
export function storedBackupFailure(failure: DesktopFailure): string {
  return JSON.stringify(failure.params ? { code: failure.code, params: failure.params } : { code: failure.code })
}

/** The sentence of a stored last error. A text that is not a stored failure reads as it is. */
export function backupFailureMessage(t: TFunction, stored: string): string {
  const failure = parseStoredFailure(stored)
  return failure === null ? stored : desktopFailureMessage(t, failure)
}

function parseStoredFailure(stored: string): { code: string; params?: Record<string, string | number> } | null {
  if (!stored.startsWith('{')) return null
  try {
    const value: unknown = JSON.parse(stored)
    if (typeof value !== 'object' || value === null) return null
    const { code, params } = value as { code?: unknown; params?: unknown }
    if (typeof code !== 'string') return null
    return typeof params === 'object' && params !== null
      ? { code, params: params as Record<string, string | number> }
      : { code }
  } catch {
    return null
  }
}
