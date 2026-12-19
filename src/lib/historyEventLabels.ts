import type { TFunction } from 'i18next'
import { en } from '../i18n/locales/en'
import type { HistoryEvent } from '../services/historyService'

/** Every event with its name: one that is added without a name does not compile. */
const EVENT_NAMES: Record<HistoryEvent, string> = en.history.event

/** Every event type, for an event filter over the whole record (the History page, an order's History tab). */
export const HISTORY_EVENTS = Object.keys(EVENT_NAMES) as HistoryEvent[]

/**
 * A short name per history event, for picking one (the event filter of the
 * order's History tab and of the History page). The entries themselves read as
 * sentences, built in `historySentences`. An event this version of the app does
 * not know reads as it is stored.
 */
export function historyEventLabel(t: TFunction, event: HistoryEvent): string {
  return Object.hasOwn(EVENT_NAMES, event) ? t(`history.event.${event}`) : event
}
