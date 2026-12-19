import type { Translated } from '../../catalog'
import type { failure as english } from '../en/failure'

export const failure = {
  noConnection: 'Keine Verbindung zum Server. Prüfen Sie das Netzwerk und versuchen Sie es erneut.',
  sessionEnded: 'Ihre Sitzung ist beendet. Bitte melden Sie sich erneut an.',
  recordChanged:
    'Dies wurde inzwischen geändert, daher ist die Aktion nicht mehr möglich. Die Ansicht zeigt jetzt den aktuellen Stand.',
  notAllowed: 'Sie sind dazu nicht berechtigt. Wenden Sie sich an einen Admin.',
  approvalRequestClosed: 'Diese Anfrage ist nicht mehr offen: Sie wurde beantwortet, ist abgelaufen oder wurde zurückgezogen.',
  customerEmailMissing: 'Der Kunde hat keine E-Mail-Adresse. Fügen Sie dem Kunden eine hinzu und senden Sie dann die Anfrage.',
  stockExceeded: 'Nicht genug verfügbar. Der Bestand hat sich inzwischen geändert.',
  stockExceededBy: 'Nur {available} verfügbar. Der Bestand hat sich inzwischen geändert.',
  wrongCredentials: 'E-Mail oder Passwort ist falsch.',
  tooManyAttempts: 'Zu viele Versuche. Warten Sie einen Moment und versuchen Sie es erneut.',
  samePassword: 'Das neue Passwort muss sich vom aktuellen unterscheiden.',
  weakPassword: 'Dieses Passwort ist zu schwach. Wählen Sie ein längeres oder weniger gängiges.',
  emailTaken: 'Ein Konto mit dieser E-Mail-Adresse gibt es bereits.',
  accountInHistory:
    'Dieses Konto kommt im Verlauf vor und kann nicht gelöscht werden. Der Verlauf ist eine Aufzeichnung, die aufbewahrt wird.',
} satisfies Translated<typeof english>
