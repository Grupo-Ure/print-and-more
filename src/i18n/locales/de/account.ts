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
  password: {
    change: 'Passwort ändern',
    changeText: 'Wählen Sie ein Passwort mit mindestens {count} Zeichen.',
    choose: 'Passwort festlegen',
    chooseText:
      'Ihr Konto wurde mit einem vorläufigen Passwort angelegt. Legen Sie ein eigenes fest, um fortzufahren.',
    new: 'Neues Passwort',
    repeat: 'Neues Passwort wiederholen',
    save: 'Passwort speichern',
    tooShort: 'Verwenden Sie mindestens {count} Zeichen.',
    mismatch: 'Die beiden Eingaben stimmen nicht überein.',
    saved: 'Passwort geändert',
    notSaved: 'Das Passwort konnte nicht geändert werden.',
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
