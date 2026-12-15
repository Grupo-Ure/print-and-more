import type { Translated } from '../../catalog'
import type { account as english } from '../en/account'

export const account = {
  profile: {
    language: 'Sprache',
    languageNotSaved: 'Die Sprache konnte nicht gespeichert werden.',
  },
} satisfies Translated<typeof english>
