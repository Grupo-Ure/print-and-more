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
