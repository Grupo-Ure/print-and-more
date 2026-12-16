import type { Translated } from '../../catalog'
import type { shared as english } from '../en/shared'

export const shared = {
  date: {
    today: 'Heute',
    tomorrow: 'Morgen',
    yesterday: 'Gestern',
  },
  productPicker: {
    all: 'Alle Produkte',
    search: 'Produkt suchen…',
    notFound: 'Keine Produkte gefunden',
  },
  log: {
    openProduct: 'Dieses Produkt öffnen',
  },
} satisfies Translated<typeof english>
