import type { Translated } from '../../catalog'
import type { orders as english } from '../en/orders'

export const orders = {
  list: {
    search: 'Suche',
    searchCustomer: 'Kunde suchen',
    searchPlaceholder: 'Kunde suchen...',
    clearSearch: 'Suche löschen',
    showArchived: 'Archivierte anzeigen',
    empty: 'Es gibt noch keine Aufträge.',
    noMatch: 'Keine Aufträge entsprechen der Suche oder den Filtern.',
    notLoaded: 'Aufträge konnten nicht geladen werden',
    actions: 'Auftragsaktionen',
    duplicate: 'Auftrag duplizieren',
    delete: 'Auftrag löschen',
  },
  filter: {
    byStatus: 'Nach Status filtern',
    byDepartment: 'Nach Bereich filtern',
    byDeadline: 'Nach Termin filtern',
    status: 'Status',
    allStatuses: 'Alle Status',
    deadline: 'Termin (von / bis)',
    deadlineFrom: 'Termin von',
    deadlineTo: 'Termin bis',
    intake: 'Eingang (von / bis)',
    intakeFrom: 'Eingang von',
    intakeTo: 'Eingang bis',
    reset: 'Zurücksetzen',
  },
  delete: {
    title: 'Auftrag löschen?',
    text: 'Sie sind dabei, das Angebot für {customer} endgültig zu löschen. Alle Produkte und verknüpften Dateien werden entfernt. Dies kann nicht rückgängig gemacht werden.',
    done: 'Auftrag gelöscht',
    failed: 'Auftrag konnte nicht gelöscht werden',
  },
} satisfies Translated<typeof english>
