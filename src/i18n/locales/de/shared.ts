import type { Translated } from '../../catalog'
import type { shared as english } from '../en/shared'

export const shared = {
  action: {
    add: 'Hinzufügen',
    cancel: 'Abbrechen',
    clearFilter: 'Zurücksetzen',
    close: 'Schließen',
    confirm: 'Bestätigen',
    delete: 'Löschen',
    edit: 'Bearbeiten',
    remove: 'Entfernen',
    save: 'Speichern',
    saving: 'Wird gespeichert…',
  },
  answer: {
    yes: 'Ja',
    no: 'Nein',
  },
  field: {
    name: 'Name',
    email: 'E-Mail',
    phone: 'Telefon',
    note: 'Notiz',
    address: 'Adresse',
    orderNumber: 'Auftrag:',
  },
  count: {
    orders_one: '{count} Auftrag',
    orders_other: '{count} Aufträge',
    customers_one: '{count} Kunde',
    customers_other: '{count} Kunden',
  },
  loading: 'Wird geladen…',
  date: {
    today: 'Heute',
    tomorrow: 'Morgen',
    yesterday: 'Gestern',
  },
  dateRange: {
    label: 'Zeitraum',
    any: 'Beliebiges Datum',
    from: 'Ab {date}',
    until: 'Bis {date}',
  },
  deadline: {
    none: 'Kein Termin',
    exact: 'Termin: {date}',
    dueOn: 'Fällig am {date}',
    due: 'Fällig {day}',
    today: 'heute',
    tomorrow: 'morgen',
    yesterday: 'gestern',
  },
  closed: {
    justNow: '{status} gerade eben',
    minutesAgo: '{status} vor {minutes} Min.',
    today: '{status} heute um {time} Uhr',
    yesterday: '{status} gestern um {time} Uhr',
    on: '{status} am {date}',
  },
  duration: {
    minutes: '{minutes} Min.',
    hours: '{hours} Std.',
    hoursAndMinutes: '{hours} Std. {minutes} Min.',
  },
  flag: {
    highPriority: 'Hohe Priorität',
    emailBounced: 'E-Mail unzustellbar',
    emailBouncedOn: 'E-Mail am {date} unzustellbar — Nachrichten an diese Adresse kommen nicht an',
  },
  userPicker: {
    unassigned: 'Nicht zugewiesen',
    search: 'Benutzer suchen…',
    notFound: 'Keine Benutzer gefunden',
  },
  productPicker: {
    all: 'Alle Produkte',
    search: 'Produkt suchen…',
    notFound: 'Keine Produkte gefunden',
  },
  eventPicker: {
    label: 'Ereignis',
    all: 'Alle Ereignisse',
    search: 'Ereignis suchen…',
    notFound: 'Keine Ereignisse gefunden',
  },
  recordPicker: {
    label: 'Datensatz',
    all: 'Alle Datensätze',
    search: 'Auftragsnummer, Kunde, Lagerartikel, Datei…',
    typeToSearch: 'Suchbegriff eingeben',
    notFound: 'Keine Datensätze gefunden',
  },
  wholeNumber: {
    range: 'Geben Sie eine ganze Zahl von {min} bis {max} ein',
    rangeOrEmpty: 'Geben Sie eine ganze Zahl von {min} bis {max} ein oder lassen Sie das Feld leer',
  },
  emailTemplate: {
    testMessage: 'Testnachricht',
    approvalDecided: 'Freigabe entschieden',
    approvalWithdrawn: 'Freigabeanfrage zurückgezogen',
    approvalExpired: 'Freigabeanfrage abgelaufen',
    backupMissing: 'Sicherung fehlt',
    backupUndelivered: 'Sicherung nicht abgelegt',
  },
  approvalNote: {
    contactMe: 'Der Kunde wünscht eine Kontaktaufnahme',
  },
  log: {
    quote: '„{text}“',
    openProduct: 'Dieses Produkt öffnen',
  },
  navigation: {
    stampStock: 'Stempelbestand',
    textileStock: 'Textilbestand',
  },
  accessDenied: {
    title: 'Zugriff verweigert',
    backToOrders: 'Zurück zu den Aufträgen',
  },
  crash: {
    title: 'Etwas ist schiefgelaufen',
    text: 'Auf der Seite ist ein unerwarteter Fehler aufgetreten. Er wurde protokolliert; Sie können es erneut versuchen oder die App neu laden.',
    errorId: 'Fehler-ID: {id}',
    tryAgain: 'Erneut versuchen',
    reload: 'Neu laden',
  },
  releaseNotes: {
    title: 'Versionshinweise',
    latest: 'Aktuell: {version}, {date}',
    empty: 'Noch keine Versionen.',
    notLoaded: 'Konnte nicht geladen werden.',
    viewOnGitHub: 'Auf GitHub ansehen',
  },
} satisfies Translated<typeof english>
