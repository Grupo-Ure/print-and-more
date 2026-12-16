/** The product list, the product being added, and the product's header, banner, Basic info and Settings tabs. */
export const products = {
  title: 'Products',
  empty: 'No products yet.',
  list: {
    timeLogged: 'Time logged on this product',
  },
  new: {
    add: 'Add product',
    heading: 'New product',
    ofType: 'New {type}',
    text: 'Fill the product in and press Add product. It gets its number once saved.',
  },
  unknownType: 'Unknown product type “{type}” — this build has no form for it.',
  delete: {
    title: 'Permanently delete this product?',
    confirm: 'Delete product',
    failed: 'Product could not be deleted',
  },
  cancel: {
    title: 'Cancel this product?',
    withdrawsRequest: '{product} — its approval request is withdrawn first.',
    withdrawsMailedRequest:
      '{product} — its approval request is withdrawn first, and the customer is mailed that the link no longer works.',
    confirm: 'Cancel product',
    withdrawFailed: 'The approval request could not be withdrawn — the product was not cancelled',
    failed: 'Product could not be cancelled',
  },
  settings: {
    intro: "These settings override the order's settings for this product only.",
    separateDeadline: 'Separate deadline',
    separateDelivery: 'Separate delivery type',
    separatePriority: 'Separate priority',
    failed: 'Save failed',
  },
} as const
