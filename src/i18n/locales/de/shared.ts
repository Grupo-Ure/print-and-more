import type { Translated } from '../../catalog'
import type { shared as english } from '../en/shared'

export const shared = {
  date: {
    today: 'Heute',
    tomorrow: 'Morgen',
    yesterday: 'Gestern',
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
  productPicker: {
    all: 'Alle Produkte',
    search: 'Produkt suchen…',
    notFound: 'Keine Produkte gefunden',
  },
  recordPicker: {
    label: 'Datensatz',
    all: 'Alle Datensätze',
    search: 'Auftragsnummer, Kunde, Lagerartikel, Datei…',
    typeToSearch: 'Suchbegriff eingeben',
    notFound: 'Keine Datensätze gefunden',
  },
  log: {
    openProduct: 'Dieses Produkt öffnen',
  },
} satisfies Translated<typeof english>
