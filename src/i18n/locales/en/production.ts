/** The production view: the feed of products and the strip above the selected one. */
export const production = {
  feed: {
    everyone: 'Everyone',
    captionUser: 'Showing products assigned to {user}.',
    captionDeletedUser: 'Showing products assigned to a deleted user.',
    captionEveryone: 'Showing all products in pre-press and production.',
    empty: 'No products in pre-press or production.',
    emptyForUser: 'No products in pre-press or production for this user.',
    notLoaded: 'Production products could not be loaded',
    highPriority: 'High Priority',
    new: 'New',
    newHint: 'New — not opened yet',
    assignedTo: 'Assigned to {user}',
  },
  product: {
    select: 'Select a product on the left to work on it.',
    loading: 'Loading product…',
    notLoaded: 'Product could not be loaded.',
    noDeadline: 'Deadline: none',
    openInOrders: 'Open in orders',
    openInOrdersHint: 'Open this order in the orders view',
  },
} as const
