import type { Translated } from '../../catalog'
import type { auditExport as english } from '../en/auditExport'

export const auditExport = {
  intro:
    'Die Geschäftsunterlagen und die Aufzeichnungen ihrer Geschäftsvorfälle für einen Zeitraum, als Datei zur Übergabe an die Betriebsprüfung. Jeder Auftrag, zu dem ein Geschäftsvorfall im Zeitraum gehört, wird vollständig exportiert, so wie er heute vorliegt.',
  adminOnly: 'Der Datenexport für die Betriebsprüfung erfordert ein Admin-Konto.',
  period: 'Zeitraum',
  periodHint: 'Ganze Tage, beide eingeschlossen, in der Zeitzone des Betriebs.',
  transactions: 'Geschäftsvorfälle',
  transactionsHint:
    'Die Gruppen der Geschäftsvorfälle, die exportiert werden. Wird eine Gruppe weggelassen, ist der Export eingeschränkt; die Datei weist das aus.',
  narrowed: 'Eingeschränkter Export: Die Datei weist aus, welche Gruppen weggelassen wurden.',
  format: 'Format',
  formatHint:
    'JSON enthält das gesamte Dokument in einer Datei. CSV ist eine Tabelle je Datensatzart, zusammen mit dem Exportprotokoll, in einem .zip-Archiv. PDF ist die lesbare Übersicht: das Exportprotokoll und jeder Geschäftsvorfall, formuliert wie auf der Seite „Verlauf“.',
  submit: 'Exportieren',
  failed: 'Der Export konnte nicht erstellt werden',
  // A list after a colon, so the counted nouns need no case ending.
  done: 'Exportiert: {transactions}, {orders}, {customers}.',
  transactionCount_one: '{count} Geschäftsvorfall',
  transactionCount_other: '{count} Geschäftsvorfälle',
  fileName: 'datenexport-betriebspruefung_{from}_{to}.{extension}',
  group: {
    orderLifecycle: 'Auftragsstatus',
    orderTerms: 'Auftragskonditionen',
    workedTime: 'Arbeitszeit',
    correspondence: 'Korrespondenz',
  },
  groupHint: {
    orderLifecycle:
      'Erstellt, in Bearbeitung genommen, abgeschlossen, abgerechnet, bar abgeschlossen, wieder geöffnet, storniert',
    orderTerms: 'Termin, Lieferart, Priorität, Zahlungsart und Abrechnungsnotiz geändert',
    products: 'Erstellt, Spezifikation geändert, Einstellungen geändert, freigegeben, fertig, storniert',
    customerApproval: 'Korrekturabzüge gesendet, freigegeben, Änderungen gewünscht, abgelaufen, zurückgezogen',
    workedTime: 'Auf ein Produkt erfasste Zeit',
    files: 'Einem Auftrag hinzugefügt, umbenannt, Rolle geändert',
    customers: 'Angelegt und geändert',
    correspondence: 'Zu einem Auftrag gesendete E-Mails',
    stock: 'Von Hand gebucht und durch eine Freigabe abgebucht',
  },
  record: {
    products: 'Produkte',
    customers: 'Kunden',
    files: 'Dateien',
    fileLinks: 'Dateiverknüpfungen',
    timeLogs: 'Zeiteinträge',
    approvalRounds: 'Freigaberunden',
    approvalRoundFiles: 'Dateien der Freigaberunden',
    sentMails: 'Gesendete E-Mails',
    stampModels: 'Stempelmodelle',
    textileVariants: 'Textilvarianten',
    people: 'Personen',
    erasureRuns: 'Löschläufe',
  },
  statement: {
    period: 'Zeitraum: {from} bis {to}',
    produced: 'Erstellt: {datetime} durch {producer}',
    system: 'das System',
    exported: 'Exportierte Geschäftsvorfälle: {groups}',
    leftOut: 'Nicht enthalten: {groups}',
    noGroups: 'keine',
    fullContent:
      'Dieses PDF listet die Geschäftsvorfälle auf. Der vollständige Inhalt der Datensätze steht in den JSON- und CSV-Exporten desselben Zeitraums.',
  },
  table: {
    inThisExport: 'In diesem Export',
    rows: 'Zeilen',
    date: 'Datum',
    transaction: 'Geschäftsvorfall',
    record: 'Betrifft',
    person: 'Person',
    entry: 'Eintrag',
  },
  page: 'Seite {page} von {total}',
} satisfies Translated<typeof english>
