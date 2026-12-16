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
  settings: {
    intro: 'Diese Einstellungen überschreiben die Einstellungen des Auftrags nur für dieses Produkt.',
    separateDeadline: 'Abweichender Termin',
    separateDelivery: 'Abweichende Lieferart',
    separatePriority: 'Abweichende Priorität',
    failed: 'Speichern fehlgeschlagen',
  },
} satisfies Translated<typeof english>
