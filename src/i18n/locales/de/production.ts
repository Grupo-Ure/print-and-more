import type { Translated } from '../../catalog'
import type { production as english } from '../en/production'

export const production = {
  feed: {
    everyone: 'Alle',
    captionUser: 'Angezeigt werden die Produkte, die {user} zugewiesen sind.',
    captionDeletedUser: 'Angezeigt werden die Produkte, die einem gelöschten Benutzer zugewiesen sind.',
    captionEveryone: 'Angezeigt werden alle Produkte in PrePress und Produktion.',
    empty: 'Keine Produkte in PrePress oder Produktion.',
    emptyForUser: 'Für diesen Benutzer gibt es keine Produkte in PrePress oder Produktion.',
    notLoaded: 'Produkte der Produktion konnten nicht geladen werden',
    highPriority: 'Hohe Priorität',
    new: 'Neu',
    newHint: 'Neu — noch nicht geöffnet',
    assignedTo: 'Zugewiesen an {user}',
  },
  product: {
    select: 'Wählen Sie links ein Produkt aus, um daran zu arbeiten.',
    loading: 'Produkt wird geladen…',
    notLoaded: 'Produkt konnte nicht geladen werden.',
    noDeadline: 'Termin: keiner',
    openInOrders: 'In Aufträgen öffnen',
    openInOrdersHint: 'Diesen Auftrag in der Auftragsansicht öffnen',
  },
} satisfies Translated<typeof english>
