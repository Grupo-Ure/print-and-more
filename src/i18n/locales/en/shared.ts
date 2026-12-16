/** Texts used in more than one part of the app. */
export const shared = {
  action: {
    cancel: 'Cancel',
    close: 'Close',
    confirm: 'Confirm',
    save: 'Save',
    saving: 'Saving…',
  },
  field: {
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    note: 'Note',
    address: 'Address',
  },
  loading: 'Loading…',
  date: {
    today: 'Today',
    tomorrow: 'Tomorrow',
    yesterday: 'Yesterday',
  },
  dateRange: {
    label: 'Date range',
    any: 'Any date',
    from: 'From {date}',
    until: 'Until {date}',
  },
  deadline: {
    none: 'No deadline',
    exact: 'Deadline: {date}',
    dueOn: 'Due {date}',
    due: 'Due {day}',
    today: 'today',
    tomorrow: 'tomorrow',
    yesterday: 'yesterday',
  },
  closed: {
    justNow: '{status} just now',
    minutesAgo: '{status} {minutes} min ago',
    today: '{status} today at {time}',
    yesterday: '{status} yesterday at {time}',
    on: '{status} on {date}',
  },
  duration: {
    minutes: '{minutes} min',
    hours: '{hours} h',
    hoursAndMinutes: '{hours} h {minutes} min',
  },
  flag: {
    highPriority: 'High priority',
    emailBounced: 'Email bounced',
    emailBouncedOn: 'Email bounced on {date} — mail to this address does not arrive',
  },
  userPicker: {
    unassigned: 'Unassigned',
    search: 'Search user…',
    notFound: 'No users found',
  },
  productPicker: {
    all: 'All products',
    search: 'Search product…',
    notFound: 'No products found',
  },
  eventPicker: {
    label: 'Event',
    all: 'All events',
    search: 'Search event…',
    notFound: 'No events found',
  },
  recordPicker: {
    label: 'Record',
    all: 'Every record',
    search: 'Order number, customer, stock item, file…',
    typeToSearch: 'Type to search',
    notFound: 'No records found',
  },
  wholeNumber: {
    range: 'Enter a whole number from {min} to {max}',
    rangeOrEmpty: 'Enter a whole number from {min} to {max}, or leave it empty',
  },
  emailTemplate: {
    testMessage: 'Test message',
    approvalDecided: 'Approval decided',
    approvalWithdrawn: 'Approval withdrawn',
    approvalExpired: 'Approval expired',
  },
  log: {
    quote: '“{text}”',
    openProduct: 'Open this product',
  },
  navigation: {
    stampStock: 'Stamp stock',
    textileStock: 'Textile stock',
  },
  accessDenied: {
    title: 'Access denied',
    backToOrders: 'Back to orders',
  },
  crash: {
    title: 'Something went wrong',
    text: 'The page hit an unexpected error. It has been logged; you can try again or reload the app.',
    errorId: 'Error ID: {id}',
    tryAgain: 'Try again',
    reload: 'Reload',
  },
  releaseNotes: {
    title: 'Release notes',
    latest: 'Latest: {version}, {date}',
    empty: 'No releases yet.',
    notLoaded: 'Could not be loaded.',
    viewOnGitHub: 'View on GitHub',
  },
} as const
