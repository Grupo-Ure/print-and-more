import type { Translated } from '../../catalog'
import type { account as english } from '../en/account'

export const account = {
  menu: {
    greeting: 'Hallo, {name}',
    since: 'Seit {date}',
    profileSettings: 'Profileinstellungen',
    signOut: 'Abmelden',
  },
  profile: {
    language: 'Sprache',
    languageNotSaved: 'Die Sprache konnte nicht gespeichert werden.',
  },
} satisfies Translated<typeof english>
