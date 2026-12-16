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
  settings: {
    intro: 'Diese Einstellungen überschreiben die Einstellungen des Auftrags nur für dieses Produkt.',
    separateDeadline: 'Abweichender Termin',
    separateDelivery: 'Abweichende Lieferart',
    separatePriority: 'Abweichende Priorität',
    failed: 'Speichern fehlgeschlagen',
  },
} satisfies Translated<typeof english>
