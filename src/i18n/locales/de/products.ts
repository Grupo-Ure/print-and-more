import type { Translated } from '../../catalog'
import type { products as english } from '../en/products'

export const products = {
  title: 'Produkte',
  empty: 'Noch keine Produkte.',
  list: {
    timeLogged: 'Auf dieses Produkt erfasste Zeit',
  },
  new: {
    add: 'Produkt hinzufügen',
    heading: 'Neues Produkt',
    ofType: 'Neu: {type}',
    text: 'Füllen Sie das Produkt aus und klicken Sie auf „Produkt hinzufügen“. Die Nummer wird beim Speichern vergeben.',
  },
  unknownType: 'Unbekannter Produkttyp „{type}“ — diese Version hat dafür kein Formular.',
  header: {
    assignedTo: 'Zugewiesen an',
    assignHint: 'Dieses Produkt zuweisen',
    assigneeFailed: 'Bearbeiter konnte nicht geändert werden',
    moreActions: 'Weitere Produktaktionen',
    downloadPdf: 'PDF herunterladen',
    pdfFailed: 'PDF konnte nicht erstellt werden',
    tabs: 'Produktbereiche',
    basicInfo: 'Basisdaten',
  },
  release: {
    title: 'Dieses Produkt für die Produktion freigeben?',
    stockNotice: 'Bestandsabgänge werden bei der Freigabe automatisch gebucht.',
    confirm: 'Freigeben',
    outOfStock: 'Nicht genug Bestand — das Produkt wurde nicht für die Produktion freigegeben',
    moreOptions: 'Weitere Freigabeoptionen',
  },
  forceRelease: {
    menu: 'Notfallfreigabe für die Produktion…',
    title: 'Notfallfreigabe für die Produktion erteilen?',
    text: 'Das Produkt geht in Produktion, obwohl seine Voraussetzungen nicht erfüllt sind. Die Notfallfreigabe wird mit Ihrem Namen und Ihrer Begründung im Auftragsverlauf festgehalten.',
    reason: 'Begründung für die Notfallfreigabe',
    submit: 'Notfallfreigabe erteilen',
  },
  done: {
    title: 'Produkt fertig melden?',
    finishesOrder: 'Dies ist das letzte offene Produkt — der Auftrag wird abgeschlossen.',
    confirm: 'Fertig melden',
  },
  statusFailed: 'Status konnte nicht aktualisiert werden',
  delete: {
    title: 'Dieses Produkt endgültig löschen?',
    confirm: 'Produkt löschen',
    failed: 'Produkt konnte nicht gelöscht werden',
  },
  cancel: {
    title: 'Dieses Produkt stornieren?',
    withdrawsRequest: '{product} — die Freigabeanfrage wird zuerst zurückgezogen.',
    withdrawsMailedRequest:
      '{product} — die Freigabeanfrage wird zuerst zurückgezogen, und der Kunde erhält eine E-Mail, dass der Link nicht mehr funktioniert.',
    confirm: 'Produkt stornieren',
    withdrawFailed: 'Die Freigabeanfrage konnte nicht zurückgezogen werden — das Produkt wurde nicht storniert',
    failed: 'Produkt konnte nicht storniert werden',
  },
  banner: {
    done: 'Dieses Produkt ist fertig und kann nicht mehr geändert werden.',
    inProduction: 'Dieses Produkt ist in Produktion und kann nicht geändert werden.',
    awaitingApproval:
      'Wartet auf die Freigabe des Kunden — das Produkt ist gesperrt, bis er antwortet. Um es zu ändern, ziehen Sie die Anfrage im Tab „Dateien“ zurück.',
    changesRequested:
      'Runde {round}: Der Kunde hat Änderungen gewünscht. Senden Sie im Tab „Dateien“ eine neue Runde, oder ein Admin erteilt die Notfallfreigabe.',
    approvalExpired:
      'Runde {round}: Der Kunde hat nicht geantwortet, bevor der Link abgelaufen ist. Senden Sie im Tab „Dateien“ eine neue Runde, oder ein Admin erteilt die Notfallfreigabe.',
    approvalWithdrawn:
      'Runde {round} wurde zurückgezogen. Senden Sie im Tab „Dateien“ eine neue Runde, oder ein Admin erteilt die Notfallfreigabe.',
    outOfStock:
      'Dieses Produkt kann nicht für die Produktion freigegeben werden — der Bestand reicht nicht für: {items}.',
  },
  settings: {
    intro: 'Diese Einstellungen überschreiben die Einstellungen des Auftrags nur für dieses Produkt.',
    separateDeadline: 'Abweichender Termin',
    separateDelivery: 'Abweichende Lieferart',
    separatePriority: 'Abweichende Priorität',
    failed: 'Speichern fehlgeschlagen',
  },
} satisfies Translated<typeof english>
