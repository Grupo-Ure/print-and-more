import type { Translated } from '../../catalog'
import type { productionSheet as english } from '../en/productionSheet'

export const productionSheet = {
  unknownCustomer: 'Unbekannt',
  created: 'Erstellt',
  highPriority: 'HOCH',
  specification: 'Spezifikation',
  field: 'Feld',
  value: 'Wert',
  widthMm: 'Breite (mm)',
  heightMm: 'Höhe (mm)',
  pad: 'Kissen',
  garmentType: 'Textilart',
  suppliedBy: 'Herkunft',
  byCustomer: 'Kundenware',
  byShop: 'Eigenware',
  pieces_one: '{count} Stück',
  pieces_other: '{count} Stück',
  noGarments: 'Keine Textilien.',
  noDesigns: 'Keine Motive.',
  page: 'Seite {page} / {total}',
} satisfies Translated<typeof english>
