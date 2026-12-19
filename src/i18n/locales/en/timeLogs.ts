/** The product's Time logs tab and the quick entry on its Basic info tab. */
export const timeLogs = {
  total: 'Total: {duration}',
  empty: 'No time logged yet.',
  loggedBy: 'Logged by {user}',
  byUser: '(by {user})',
  log: 'Log time',
  loggedSoFar: 'Logged so far: {duration}',
  all: 'All logs',
  minutes: 'Minutes to log',
  minutesPlaceholder: 'min',
  done: '{duration} logged for {user}',
  failed: 'Time could not be logged',
  delete: {
    title: 'Delete this time log?',
    text: '{duration} logged for {user} on {date}.',
    unknownUser: 'unknown',
    confirm: 'Delete log',
    failed: 'Time log could not be deleted',
  },
} as const
