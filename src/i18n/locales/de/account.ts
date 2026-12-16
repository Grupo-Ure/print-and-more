import type { Translated } from '../../catalog'
import type { account as english } from '../en/account'

export const account = {
  signIn: {
    title: 'Willkommen zurück',
    text: 'Melden Sie sich an, um fortzufahren',
    emailExample: 'name@beispiel.de',
    password: 'Passwort',
    submit: 'Anmelden',
    submitting: 'Anmeldung läuft…',
    or: 'oder',
    google: 'Mit Google anmelden',
    redirecting: 'Weiterleitung…',
    failed: 'Anmeldung fehlgeschlagen. Bitte versuchen Sie es erneut.',
    googleFailed: 'Anmeldung mit Google fehlgeschlagen. Bitte versuchen Sie es erneut.',
  },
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
