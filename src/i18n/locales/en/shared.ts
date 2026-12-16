/** Texts used in more than one part of the app. */
export const shared = {
  date: {
    today: 'Today',
    tomorrow: 'Tomorrow',
    yesterday: 'Yesterday',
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
  productPicker: {
    all: 'All products',
    search: 'Search product…',
    notFound: 'No products found',
  },
  recordPicker: {
    label: 'Record',
    all: 'Every record',
    search: 'Order number, customer, stock item, file…',
    typeToSearch: 'Type to search',
    notFound: 'No records found',
  },
  log: {
    openProduct: 'Open this product',
  },
} as const
