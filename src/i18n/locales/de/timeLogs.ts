import type { Translated } from '../../catalog'
import type { timeLogs as english } from '../en/timeLogs'

export const timeLogs = {
  total: 'Gesamt: {duration}',
  empty: 'Noch keine Zeit erfasst.',
  loggedBy: 'Erfasst von {user}',
  byUser: '(von {user})',
  log: 'Zeit erfassen',
  loggedSoFar: 'Bisher erfasst: {duration}',
  all: 'Alle Einträge',
  minutes: 'Zu erfassende Minuten',
  minutesPlaceholder: 'Min.',
  done: '{duration} für {user} erfasst',
  failed: 'Zeit konnte nicht erfasst werden',
  delete: {
    title: 'Diesen Zeiteintrag löschen?',
    text: '{duration} für {user} am {date} erfasst.',
    unknownUser: 'unbekannt',
    confirm: 'Eintrag löschen',
    failed: 'Zeiteintrag konnte nicht gelöscht werden',
  },
} satisfies Translated<typeof english>
