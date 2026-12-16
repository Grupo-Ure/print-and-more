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
} satisfies Translated<typeof english>
