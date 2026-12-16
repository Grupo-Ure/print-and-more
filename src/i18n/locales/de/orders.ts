import type { Translated } from '../../catalog'
import type { orders as english } from '../en/orders'

export const orders = {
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
} satisfies Translated<typeof english>
